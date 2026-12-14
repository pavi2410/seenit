import { db } from "./db";
import { z } from "zod";

const ticket = z.object({
  data: z.array(
    z.object({
      status: z.string(),
      details: z.object({ error: z.string().optional() }).optional(),
    }),
  ),
});
// Retry transport failures on the next scheduled pass. No notification leaves
// this service unless a device explicitly registers and the worker opts in.
export async function deliver(
  send: (url: string, init: RequestInit) => Promise<Response> = fetch,
  onlyUser: string | null = null,
) {
  if (process.env.ENABLE_PUSH !== "true") return;
  const due =
    await db`select p.user_id,p.event_key,a.message from pending_push p join alerts a using(user_id,event_key) where (${onlyUser}::text is null or p.user_id=${onlyUser}) and p.attempts<4 and a.created_at>now()-interval '24 hours' order by a.created_at limit 50`;
  for (const event of due) {
    const { user_id: uid, event_key: key } = event;
    const devices = await db`select token from devices where user_id=${uid} limit 20`;
    if (devices.length)
      try {
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (process.env.EXPO_ACCESS_TOKEN)
          headers.Authorization = "Bearer " + process.env.EXPO_ACCESS_TOKEN;
        const res = await send("https://exp.host/--/api/v2/push/send", {
          method: "POST",
          headers,
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify(
            devices.map((d: { token: string }) => ({
              to: d.token,
              title: "SeenIt",
              body: event.message,
              sound: "default",
            })),
          ),
        });
        if (!res.ok) throw Error("Transport error");
        const result = ticket.parse(await res.json()).data;
        for (const [i, r] of result.entries())
          if (r.details?.error === "DeviceNotRegistered" && devices[i]) {
            await db`delete from devices where user_id=${uid} and token=${devices[i].token}`;
          }
        if (!result.some((r) => r.status === "ok"))
          throw Error("No device accepted the notification");
      } catch {
        await db`update pending_push set attempts=attempts+1 where user_id=${uid} and event_key=${key}`;
        continue;
      }
    await db`delete from pending_push where user_id=${uid} and event_key=${key}`;
  }
}
