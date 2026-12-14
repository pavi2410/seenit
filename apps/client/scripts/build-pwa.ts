import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { Glob } from "bun";

const dist = import.meta.dir + "/../dist";
const worker = await readFile(import.meta.dir + "/worker.js", "utf8");
const install = await readFile(import.meta.dir + "/../public/install.js", "utf8");
// Only production exports register the worker. Metro must always serve current source.
await writeFile(
  dist + "/install.js",
  install +
    `
if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("/sw.js").catch(error =>
    console.warn("SeenIt offline mode unavailable", error)
  );
}
`,
);

const files = ["index.html", "manifest.webmanifest", "install.js"];
for (const pattern of [
  "icons/*.png",
  "_expo/static/js/web/*.js",
  "_expo/static/css/*.css",
  "assets/**/*.*",
]) {
  for await (const file of new Glob(pattern).scan({ cwd: dist })) files.push(file);
}
if (!files.some((file) => file.startsWith("_expo/static/js/web/")))
  throw Error("Missing Expo web bundles");
const version = createHash("sha256").update(worker);
for (const file of files.sort()) version.update(file).update(await readFile(dist + "/" + file));
const build = {
  name: "seenit-shell-" + version.digest("hex").slice(0, 16),
  files: files.map((file) => "/" + file),
};
await writeFile(dist + "/sw.js", "self.seenItBuild = " + JSON.stringify(build) + ";\n" + worker);
console.log("Prepared", files.length, "offline files for", build.name);
