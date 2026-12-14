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
  const save = () =>
    app.request(path, { method: "PUT", headers, body: JSON.stringify({ p, revision: 0 }) });
  assert.equal((await save()).status, 200);
  assert.equal((await save()).status, 409);
  const state = await (await app.request(path, { headers })).json();
  assert.deepEqual(state, { p, revision: 1 });
  assert.equal((await app.request(root + "/me/alerts", { headers })).status, 200);
  console.log(
    "Verified auth, private profile, revision conflict, alerts and PostgreSQL round-trip",
  );
} finally {
  await db`delete from profiles where user_id in (select id from "user" where email=${email})`;
  await db`delete from "user" where email=${email}`;
  await db.close();
}
