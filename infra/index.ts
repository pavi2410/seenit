import * as aws from "@pulumi/aws";
import * as pulumi from "@pulumi/pulumi";

const config = new pulumi.Config();
export const instanceType = config.get("instanceType") ?? "t9g.small";
if (!/^t9g\.(nano|micro|small|medium)$/.test(instanceType))
  throw Error("Select a supported T9g size");
const zones = aws.getAvailabilityZonesOutput({ state: "available" });
const offers = aws.ec2.getInstanceTypeOfferingsOutput({
  locationType: "availability-zone",
  filters: [{ name: "instance-type", values: [instanceType] }],
});
export const zone = pulumi.all([zones.names, offers.locations]).apply(([names, locations]) => {
  const selected = names.find((n) => locations.includes(n));
  if (!selected || names.length < 2)
    throw Error("Region needs an AZ offering " + instanceType + " and two available zones for RDS");
  return selected;
});
const vpc = new aws.ec2.Vpc("seenit", {
  cidrBlock: "10.52.0.0/16",
  enableDnsHostnames: true,
  tags: { Name: "seenit" },
});
const vpcId = vpc.id;
const internet = new aws.ec2.InternetGateway("internet", { vpcId });
const subnet = new aws.ec2.Subnet("edge", {
  vpcId,
  availabilityZone: zone,
  cidrBlock: "10.52.0.0/24",
});
const routes = new aws.ec2.RouteTable("routes", {
  vpcId,
  routes: [{ cidrBlock: "0.0.0.0/0", gatewayId: internet.id }],
});
const edge = new aws.ec2.RouteTableAssociation("public", {
  routeTableId: routes.id,
  subnetId: subnet.id,
});
const web = new aws.ec2.SecurityGroup("web", {
  vpcId,
  ingress: [80, 443].map((port) => ({
    protocol: "tcp",
    fromPort: port,
    toPort: port,
    cidrBlocks: ["0.0.0.0/0"],
  })),
  egress: [{ protocol: "-1", fromPort: 0, toPort: 0, cidrBlocks: ["0.0.0.0/0"] }],
});
const dbAccess = new aws.ec2.SecurityGroup("postgres", {
  vpcId,
  ingress: [{ protocol: "tcp", fromPort: 5432, toPort: 5432, securityGroups: [web.id] }],
});
const dbNet = new aws.rds.SubnetGroup("dbsubnets", {
  subnetIds: [1, 2].map(
    (i) =>
      new aws.ec2.Subnet("private" + i, {
        vpcId,
        availabilityZone: zones.names[i - 1],
        cidrBlock: "10.52." + i + ".0/24",
      }).id,
  ),
});
const db = new aws.rds.Instance("seenit", {
  engine: "postgres",
  engineVersion: "18",
  instanceClass: config.get("databaseClass") ?? "db.t4g.micro",
  allocatedStorage: 20,
  storageType: "gp3",
  dbName: "seenit",
  username: "dbadmin",
  manageMasterUserPassword: true,
  dbSubnetGroupName: dbNet.name,
  vpcSecurityGroupIds: [dbAccess.id],
  publiclyAccessible: false,
  storageEncrypted: true,
  backupRetentionPeriod: 7,
  deletionProtection: true,
  skipFinalSnapshot: false,
  finalSnapshotIdentifier: "seenit-" + pulumi.getStack() + "-final",
  autoMinorVersionUpgrade: true,
});
const repo = new aws.ecr.Repository("api", {
  imageTagMutability: "IMMUTABLE",
  imageScanningConfiguration: { scanOnPush: true },
});
const role = new aws.iam.Role("host", {
  assumeRolePolicy: aws.iam.assumeRolePolicyForPrincipal({ Service: "ec2.amazonaws.com" }),
});
new aws.iam.RolePolicyAttachment("ssm", {
  role: role.name,
  policyArn: "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore",
});
new aws.iam.RolePolicy("pull", {
  role: role.name,
  policy: repo.arn.apply((arn) =>
    JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        { Effect: "Allow", Action: "ecr:GetAuthorizationToken", Resource: "*" },
        {
          Effect: "Allow",
          Action: [
            "ecr:BatchGetImage",
            "ecr:BatchCheckLayerAvailability",
            "ecr:GetDownloadUrlForLayer",
          ],
          Resource: arn,
        },
      ],
    }),
  ),
});
const profile = new aws.iam.InstanceProfile("profile", { role: role.name });
const ami = aws.ssm.getParameterOutput({
  name: "/aws/service/canonical/ubuntu/server/24.04/stable/current/arm64/hvm/ebs-gp3/ami-id",
});
const host = new aws.ec2.Instance(
  "api",
  {
    ami: ami.value,
    instanceType,
    subnetId: subnet.id,
    vpcSecurityGroupIds: [web.id],
    iamInstanceProfile: profile.name,
    associatePublicIpAddress: true,
    creditSpecification: { cpuCredits: "standard" },
    metadataOptions: { httpTokens: "required", httpPutResponseHopLimit: 1 },
    rootBlockDevice: { volumeType: "gp3", volumeSize: 20, encrypted: true },
    userData: [
      "#!/bin/bash",
      "set -eu",
      "apt-get update",
      "DEBIAN_FRONTEND=noninteractive apt-get install -y docker.io docker-compose-v2",
      "systemctl enable --now docker",
      "install -d -m 750 /opt/seenit",
    ].join("\n"),
    tags: { Name: "seenit-app" },
  },
  { dependsOn: [edge] },
);
export const publicIp = new aws.ec2.Eip("address", { domain: "vpc", instance: host.id }).publicIp;
export const hostId = host.id;
export const registry = repo.repositoryUrl;
export const postgres = db.address;
