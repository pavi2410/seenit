import { Hono } from "hono";
import { cors } from "hono/cors";
import { bodyLimit } from "hono/body-limit";
import { betterAuth } from "better-auth";
import { Pool } from "pg";
import { z } from "zod";
import { db, connectionString } from "./db";
import { catalog, detail, collection, actorProfile } from "./tmdb";
import readProfile from "./profile.sql";
import alerts from "./alerts.sql";
const web = process.env.WEB_ORIGIN || "http://localhost:8087";
const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3400",
  database: new Pool({ connectionString }),
  trustedOrigins: [web],
  emailAndPassword: { enabled: true },
});
export const app = new Hono<{ Variables: { uid: string } }>();
app.use("*", cors({ origin: web, credentials: true }));
app.use("*", bodyLimit({ maxSize: 2 * 1024 * 1024 }));
app.on(["GET", "POST"], "/api/auth/*", (c) => auth.handler(c.req.raw));
app.get("/health", (c) => c.json({ status: "ok", catalog: !!process.env.TMDB_TOKEN }));
app.onError((err, c) => {
  console.error(err.message);
  return c.json({ error: "Service unavailable" }, 503);
});
const country = z
  .string()
  .regex(/^[A-Z]{2}$/)
  .catch("IN");
const id = z.string().regex(/^(movie|tv)-(?:\d{1,10}|tt\d{5,12})$/);
app.get("/catalog", async (c) => {
  const q = c.req.query("q")?.trim() || "";
  if (q.length > 120) return c.json({ error: "Query too long" }, 400);
  return c.json(await catalog(country.parse(c.req.query("country")), q));
});
app.get("/actor/:id", async (c) => {
  const id = z.coerce.number().int().positive().safeParse(c.req.param("id"));
  if (!id.success) return c.json({ error: "Invalid actor" }, 400);
  return c.json(await actorProfile(id.data));
});
app.get("/collection/:id", async (c) => {
  const id = z.coerce.number().int().positive().safeParse(c.req.param("id"));
  if (!id.success) return c.json({ error: "Invalid collection" }, 400);
  return c.json(await collection(id.data));
});
app.get("/title/:id", async (c) => {
  const key = id.safeParse(c.req.param("id"));
  if (!key.success) return c.json({ error: "Invalid ID" }, 400);
  return c.json(
    await detail(
      key.data,
      country.parse(c.req.query("country")),
      z.coerce.number().int().positive().optional().parse(c.req.query("season")),
    ),
  );
});
app.use("/me/*", async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "Sign in required" }, 401);
  c.set("uid", session.user.id);
  await next();
});
app.put("/me/device", async (c) => {
  const result = z
    .object({
      token: z
        .string()
        .max(256)
        .regex(/^(Expo|Exponent)PushToken\[[\w-]+\]$/),
      enable: z.boolean(),
    })
    .safeParse(await c.req.json());
  if (!result.success) return c.json({ error: "Invalid registration" }, 400);
  const { token, enable } = result.data;
  const uid = c.get("uid");
  if (enable) {
    if (!process.env.TMDB_TOKEN || process.env.ENABLE_PUSH !== "true")
      return c.json({ error: "Push is not configured" }, 503);
    await db`insert into devices(token,user_id) values(${token},${uid}) on conflict(token) do update set user_id=excluded.user_id`;
  } else await db`delete from devices where token=${token} and user_id=${uid}`;
  return c.json({ enabled: enable });
});
app.get("/me/alerts", async (c) => c.json(await alerts.run(db, { uid: c.get("uid") })));
app.get("/me/profile", async (c) => {
  const row = await readProfile.run(db, { uid: c.get("uid") });
  return c.json(row ? { revision: row.revision, ...JSON.parse(row.settings) } : { revision: 0 });
});
const ids = id.array().max(2000);
const strings = z.string().max(150).array().max(200);
const schema = z.object({
  revision: z.number().int().nonnegative(),
  p: z.object({
    country,
    services: strings,
    genres: strings,
    languages: strings,
    format: z.string(),
    only: z.boolean(),
    saved: ids,
    queue: ids,
    liked: ids,
    hidden: ids,
    actors: strings,
    following: ids.max(200),
    paused: ids,
    progress: z.record(
      id,
      z.object({
        minute: z.number().nonnegative(),
        index: z.number().int().nonnegative(),
        at: z.number(),
      }),
    ),
    plans: z.record(id, z.number()),
    immersive: z.boolean(),
    sample: z.boolean(),
  }),
});
app.put("/me/profile", async (c) => {
  if (!c.req.header("content-type")?.startsWith("application/json"))
    return c.json({ error: "Expected JSON" }, 415);
  const input = schema.safeParse(await c.req.json());
  if (!input.success) return c.json({ error: "Invalid profile" }, 400);
  const { revision, p } = input.data,
    uid = c.get("uid");
  const [row] =
    revision === 0
      ? await db`insert into profiles(user_id,settings) values(${uid},${db.json({ p })}) on conflict do nothing returning revision`
      : await db`update profiles set settings=${db.json({ p })},revision=revision+1,updated_at=now() where user_id=${uid} and revision=${revision} returning revision`;
  return row ? c.json(row) : c.json({ error: "Newer changes exist" }, 409);
});
export default { port: 3400, hostname: process.env.HOST || "127.0.0.1", fetch: app.fetch };
