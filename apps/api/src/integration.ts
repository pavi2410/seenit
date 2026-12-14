import { recordAlert } from "./worker";
import { deliver } from "./push";
import { fresh } from "@seenit/core";
import { strict as assert } from "node:assert";
import { db } from "./db";
if (process.env.DATABASE_URL || process.env.NODE_ENV === "production")
  throw Error("Integration test uses only the default isolated local database");
process.env.BETTER_AUTH_SECRET = crypto.randomUUID() + crypto.randomUUID();
const { app } = await import("./index");
const email = "test-" + crypto.randomUUID() + "@example.test";
const root = "http://localhost:3400";
try {
  const response = await app.request(root + "/api/auth/sign-up/email", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "http://localhost:8087" },
    body: JSON.stringify({ email, name: "Test", password: crypto.randomUUID() }),
  });
  assert.ok(response.ok, "Sign-up returned " + response.status);
  const cookie = response.headers.get("set-cookie")!.split(";")[0];
  const headers = { "content-type": "application/json", cookie };
  const path = root + "/me/profile";
  assert.equal((await app.request(path)).status, 401);
  const p = fresh();
  p.actors = ["Irrfan Khan"];
  p.saved = ["movie-tt0367110", "tv-tt5875444"];
  const save = () =>
    app.request(path, { method: "PUT", headers, body: JSON.stringify({ p, revision: 0 }) });
  assert.equal((await save()).status, 200);
  assert.equal((await save()).status, 409);
  const state = await (await app.request(path, { headers })).json();
  assert.deepEqual(state, { p, revision: 1 });
  assert.equal((await app.request(root + "/me/alerts", { headers })).status, 200);
  const [{ id }] = await db`select id from "user" where email=${email}`;
  process.env.ENABLE_PUSH = "true";
  process.env.TMDB_TOKEN = "test";
  const token = "ExpoPushToken[" + crypto.randomUUID() + "]";
  const register = (enable: boolean) =>
    app.request(root + "/me/device", {
      method: "PUT",
      headers,
      body: JSON.stringify({ token, enable }),
    });
  assert.equal((await register(true)).status, 200);
  for (let i = 0; i < 2; i++) {
    await recordAlert(db, id, "tv-1:IN:premiere:2:2027-01-01", "Show · Season 2 premieres today");
  }
  const inbox = await app.request(root + "/me/alerts", { headers });
  assert.equal((await inbox.json()).length, 1);
  const outbox = async () => await db`select attempts from pending_push where user_id=${id}`;
  assert.equal((await outbox()).length, 1);
  await deliver(async () => new Response(null, { status: 503 }), id);
  assert.equal((await outbox())[0].attempts, 1);
  let sent = "";
  await deliver(async (_, request) => {
    sent = String(request.body);
    return Response.json({ data: [{ status: "ok" }] });
  }, id);
  assert.equal(JSON.parse(sent)[0].to, token);
  assert.equal((await outbox()).length, 0);
  assert.equal((await register(false)).status, 200);
  console.log("Verified device registration and outbox retries with simulated delivery");
  console.log(
    "Verified auth, private profile, revision conflict, alerts and PostgreSQL round-trip",
  );
} finally {
  await db`delete from profiles where user_id in (select id from "user" where email=${email})`;
  await db`delete from "user" where email=${email}`;
  await db.close();
}
