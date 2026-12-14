import { parseArgs } from "node:util";

const { values } = parseArgs({ options: { port: { type: "string", default: "8091" } } });
const dist = import.meta.dir + "/../dist";
const files = new Set<string>();
for await (const file of new Bun.Glob("**/*").scan({ cwd: dist })) files.add("/" + file);
if (!files.has("/sw.js")) throw Error("Build the PWA first with bun run build:web");

const server = Bun.serve({
  hostname: "localhost",
  port: Number(values.port),
  fetch(request) {
    const { pathname } = new URL(request.url);
    const html = pathname === "/" || request.headers.get("accept")?.includes("text/html");
    const path = files.has(pathname) ? pathname : html ? "/index.html" : undefined;
    if (!path || !["GET", "HEAD"].includes(request.method))
      return new Response(null, { status: 404 });
    return new Response(Bun.file(dist + path), { headers: { "Cache-Control": "no-cache" } });
  },
});
console.log("SeenIt preview at", server.url.href);
