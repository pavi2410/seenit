import { expect, test } from "bun:test";
import { fresh, progress, rank, continuing, complete, localDay, type Title } from "./index";
import sample from "../../apps/client/src/sample.json";
const data = sample as Title[];
const s = data.find((t) => t.name === "Severance")!;
test("partial progress advances and clears its scheduled reminder", () => {
  const p = fresh();
  p.plans[s.id] = Date.now();
  const started = progress(p, s, 0, 25);
  expect(continuing(s, started)).toBe(true);
  const next = progress(started, s, 1);
  expect(next.plans[s.id]).toBeUndefined();
  expect(next.progress[s.id].minute).toBe(0);
  expect(complete(s, progress(next, s, s.episodes.length))).toBe(true);
});
test("a returning series only reappears once the episode is out", () => {
  const p = progress(fresh(), s, 9);
  expect(continuing(s, p, "2025-01-15")).toBe(false);
  expect(continuing(s, p, "2025-01-20")).toBe(true);
});
test("a favourite actor crosses genres while respecting dismissals", () => {
  const p = fresh();
  p.actors = ["Timothée Chalamet"];
  p.hidden = ["movie-693134"];
  const ranked = rank(data, p);
  expect(ranked[0].t.cast).toContain(p.actors[0]);
  expect(ranked.some((r) => p.hidden.includes(r.t.id))).toBe(false);
});
test("recent viewing has more weight and never suggests a film already watched", () => {
  const p = progress(
    fresh(),
    data.find((t) => t.id === "movie-438631")!,
    1,
  );
  const score = (when: number) => rank(data, p, when).find((r) => r.t.id === "movie-693134")!.score;
  expect(score(Date.now())).toBeGreaterThan(score(Date.now() + 86400000 * 45));
  expect(rank(data, p).some((r) => r.t.id === "movie-438631")).toBe(false);
});
test("uses the local calendar day", () =>
  expect(localDay(+new Date(2026, 2, 9, 0, 0))).toBe("2026-03-09"));
