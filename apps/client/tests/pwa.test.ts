import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const client = import.meta.dir + "/..";
const source = (file: string) => readFileSync(client + "/" + file, "utf8");

test("the Expo web template links a standalone manifest and correctly sized PNGs", () => {
  const html = source("public/index.html");
  expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');
  const manifest = JSON.parse(source("public/manifest.webmanifest"));
  expect(manifest).toMatchObject({
    name: "SeenIt",
    display: "standalone",
    scope: "/",
    start_url: "/",
  });
  expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toContain("192x192");
  expect(manifest.icons).toContainEqual(
    expect.objectContaining({ sizes: "512x512", purpose: "maskable" }),
  );
  for (const icon of [
    ...manifest.icons,
    { src: "/icons/apple-touch-icon.png", sizes: "180x180" },
  ]) {
    const bytes = readFileSync(client + "/public" + icon.src);
    expect(bytes.subarray(1, 4).toString()).toBe("PNG");
    expect(bytes.readUInt32BE(16) + "x" + bytes.readUInt32BE(20)).toBe(icon.sizes);
  }
});

test("the browser install offer survives until Preferences opens and clears on installation", () => {
  const window = new EventTarget() as EventTarget & {
    seenItPrompt?: Event;
    seenItInstalled?: boolean;
  };
  runInNewContext(source("public/install.js"), { window });
  const prompt = new Event("beforeinstallprompt", { cancelable: true });
  window.dispatchEvent(prompt);
  expect(prompt.defaultPrevented).toBeTrue();
  expect(window.seenItPrompt).toBe(prompt);
  window.dispatchEvent(new Event("appinstalled"));
  expect(window.seenItPrompt).toBeUndefined();
  expect(window.seenItInstalled).toBeTrue();
});

test("the worker limits offline responses to app navigation and exported assets", async () => {
  const origin = "https://seenit.example";
  const self = Object.assign(new EventTarget(), {
    location: { origin },
    seenItBuild: { name: "seenit-shell-test", files: ["/index.html", "/icons/icon-192.png"] },
  });
  const caches = { open: async () => ({ match: async (path: string) => path }) };
  runInNewContext(source("scripts/worker.js"), { self, caches, URL });
  function request(path: string, mode = "navigate", method = "GET") {
    let response: Promise<string> | undefined;
    self.dispatchEvent(
      Object.assign(new Event("fetch"), {
        request: { url: new URL(path, origin).href, method, mode },
        respondWith(result: Promise<string>) {
          response = result;
        },
      }),
    );
    return response;
  }
  for (const path of [
    "/",
    "/find?search=1",
    "/mine?view=library",
    "/discover?search=1",
    "/title/tv-tt14688458",
    "/actor/A%20B",
    "/queue",
    "/calendar",
    "/library",
    "/preferences",
  ]) {
    expect(await request(path)).toBe("/index.html");
  }
  expect(await request("/icons/icon-192.png", "cors")).toBe("/icons/icon-192.png");
  expect(request("/title/tv-tt14688458", "cors")).toBeUndefined();
  expect(request("/me/profile")).toBeUndefined();
  expect(request("/queue", "navigate", "POST")).toBeUndefined();
  expect(request("https://other.example/queue")).toBeUndefined();
});
