import { deliver } from "./push";
import { PgBoss } from "pg-boss";
import type { Profile } from "@seenit/core";
import { db, connectionString } from "./db";
import { detail } from "./tmdb";
export type Snapshot = { season: number; date: string; services: string[]; checkedOn?: string };
// A region may span several zones. Use one reference city for catalogue
// dates. Explicit watch reminders always use the device's own local time.
const zones: Record<string, string> = {
  IN: "Asia/Kolkata",
  US: "America/New_York",
  GB: "Europe/London",
  CA: "America/Toronto",
  AU: "Australia/Sydney",
  SG: "Asia/Singapore",
  DE: "Europe/Berlin",
  FR: "Europe/Paris",
  JP: "Asia/Tokyo",
  BR: "America/Sao_Paulo",
  KR: "Asia/Seoul",
  AE: "Asia/Dubai",
};
export function releaseDay(country: string, now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zones[country] || "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
export async function recordAlert(tx: typeof db, uid: string, eventKey: string, message: string) {
  await tx`with fresh as (
    insert into alerts(user_id,message,event_key) values(${uid},${message},${eventKey})
    on conflict do nothing returning user_id,event_key)
    insert into pending_push(user_id,event_key)
    select user_id,event_key from fresh where exists (select 1 from devices where user_id=${uid})`;
}
function isPremiere(previous: Snapshot | undefined, current: Snapshot, today: string) {
  return (
    current.date === today &&
    (previous?.checkedOn !== today || previous.date !== today || previous.season !== current.season)
  );
}
export function changes(
  name: string,
  previous: Snapshot | undefined,
  current: Snapshot,
  selected: string[],
  today: string,
) {
  const messages: string[] = [];
  const label = name + (current.season ? " · Season " + current.season : "");
  // The unique event key below lets each viewer receive this once even if
  // the premiere was announced weeks ago and the listing hasn't changed.
  if (isPremiere(previous, current, today)) {
    const included = current.services.filter(
      (service) => !selected.length || selected.includes(service),
    );
    return [
      label + " premieres today" + (included.length ? " · Listed on " + included.join(", ") : ""),
    ];
  }
  if (!previous) return messages;
  if (
    current.date &&
    (previous.date !== current.date || previous.season !== current.season) &&
    current.date > today
  )
    messages.push(label + " releases " + current.date);
  for (const platform of current.services) {
    if (selected.length && !selected.includes(platform)) continue;
    if (!previous.services.includes(platform) || previous.season !== current.season)
      messages.push(label + " is listed on " + platform);
  }
  return messages;
}
export async function monitor() {
  const users = await db`select user_id,settings::text as data from profiles`;
  const watches = new Map<string, { uid: string; services: string[] }[]>();
  for (const u of users) {
    const p: Profile = JSON.parse(u.data).p;
    for (const id of p.following) {
      const key = id + ":" + p.country;
      watches.set(key, [...(watches.get(key) ?? []), { uid: u.user_id, services: p.services }]);
    }
  }
  for (const [key, watchers] of watches) {
    const [id, country] = key.split(":");
    try {
      const { title, offer } = await detail(id, country);
      const last = title.episodes.at(-1)?.s || 0;
      const season = last ? await detail(id, country, last) : null;
      const current: Snapshot = {
        season: last,
        date: season ? season.title.episodes.find((ep) => ep.s === last)?.date || "" : title.date,
        services: (season?.offer ?? offer).included,
      };
      await db.begin(async (tx) => {
        const [prior] =
          await tx`select snapshot::text as snap from releases where title_id=${id} and country=${country} for update`;
        const today = releaseDay(country);
        current.checkedOn = today;
        const previous = prior && JSON.parse(prior.snap);
        for (const watcher of watchers) {
          const messages = changes(title.name, previous, current, watcher.services, today);
          for (const msg of messages) {
            const eventKey = isPremiere(previous, current, today)
              ? [key, "premiere", last, today].join(":")
              : key + msg;
            await recordAlert(tx, watcher.uid, eventKey, msg);
          }
        }
        await tx`insert into releases(title_id,country,snapshot) values(${id},${country},${tx.json(current)}) on conflict(title_id,country) do update set snapshot=excluded.snapshot,checked_at=now()`;
      });
    } catch (error) {
      console.error(
        "Release check failed",
        key,
        error instanceof Error ? error.message : "Unknown error",
      );
    }
  }
}
if (import.meta.main) {
  if (!process.env.TMDB_TOKEN) throw Error("Set TMDB_TOKEN for release monitoring");
  const queue = new PgBoss({ connectionString });
  queue.on("error", console.error);
  await queue.start();
  await queue.createQueue("release-check");
  await queue.schedule("release-check", "10 */6 * * *");
  await queue.work("release-check", monitor);
  if (process.env.ENABLE_PUSH === "true") {
    await queue.createQueue("release-push");
    await queue.schedule("release-push", "*/5 * * * *");
    await queue.work("release-push", async () => deliver());
  }
}
