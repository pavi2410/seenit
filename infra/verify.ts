import { strict as assert } from "node:assert";
import * as pulumi from "@pulumi/pulumi";
const resources: pulumi.runtime.MockResourceArgs[] = [];
await pulumi.runtime.setMocks(
  {
    newResource(args) {
      resources.push(args);
      return {
        id: args.name + "-id",
        state: { ...args.inputs, name: args.name, arn: "arn:aws:mock:" + args.name },
      };
    },
    call({ token, inputs }) {
      if (token.includes("getAvailabilityZones")) return { names: ["test-a", "test-b"] };
      if (token.includes("getInstanceTypeOfferings")) {
        assert.deepEqual(inputs.filters[0].values, ["t9g.small"]);
        return { locations: ["test-b"] };
      }
      if (token.includes("getParameter")) {
        assert.match(inputs.name, /arm64/);
        return { value: "ami-test" };
      }
      throw Error("Unhandled " + token);
    },
  },
  "seenit",
  "test",
  false,
);
await pulumi.runtime.runInPulumiStack(async () => {
  const stack = await import("./index");
  await new Promise<void>((resolve) =>
    pulumi.all([stack.hostId, stack.zone, stack.postgres]).apply(() => resolve()),
  );
});
const find = (type: string) => {
  const resource = resources.find((x) => x.type === type);
  assert.ok(resource, type);
  return resource.inputs;
};
const api = find("aws:ec2/instance:Instance");
assert.equal(api.instanceType, "t9g.small");
assert.equal(api.ami, "ami-test");
assert.equal(api.metadataOptions.httpTokens, "required");
const edge = resources.find((x) => x.name === "edge" && x.type === "aws:ec2/subnet:Subnet");
assert.equal(edge?.inputs.availabilityZone, "test-b");
const db = find("aws:rds/instance:Instance");
assert.equal(db.publiclyAccessible, false);
assert.equal(db.storageEncrypted, true);
assert.equal(db.engineVersion, "18");
console.log("Verified Pulumi resources against simulated EC2 availability and ARM64 AMI");
