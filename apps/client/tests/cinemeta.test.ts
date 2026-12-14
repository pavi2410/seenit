import { test, expect } from "bun:test";
import { normalize, imdb, type Meta } from "../src/cinemeta";
import { seasonGuide } from "../src/seasons";
import { fresh, progress, continuing, complete, related } from "@seenit/core";
const film: Meta = { type: "movie", id: "tt0000001", name: "Test movie", releaseInfo: "2023" };
const series: Meta = {
  type: "series",
  id: "tt0000002",
  name: "Test series",
  videos: [
    { season: 0, episode: 1, released: "2022-03-01" },
    { season: 2, episode: 1, released: "2026-03-10T00:00:00Z" },
    { season: 1, number: 1, firstAired: "2023-03-10T08:00:00Z" },
    { season: 2, episode: 2 },
  ],
};
test("short search results keep their identity when hydrated", () => {
  const hit = normalize(film);
  const full = normalize({
    ...film,
    description: "Synopsis",
    runtime: "109 min",
    released: "2023-05-11T00:00:00Z",
    cast: ["Actor"],
  });
  expect(hit.id).toBe(full.id);
  expect(imdb(full.id)).toBe(film.id);
  expect(full.minutes).toBe(109);
  expect(full.date).toBe("2023-05-11");
  expect(normalize({ ...film, id: "tt0816692" }).id).toBe("movie-157336");
});
test("one tap starts a movie and finishing it clears the queue", () => {
  const movie = normalize(film);
  const p = fresh();
  p.queue = [movie.id];
  const watching = progress(p, movie, 0);
  expect(continuing(movie, watching)).toBeTrue();
  const done = progress(watching, movie, 1);
  expect(complete(movie, done)).toBeTrue();
  expect(done.queue).toEqual([]);
});
test("series progress stays undecided until a preview has its episode list", () => {
  const full = normalize(series);
  const preview = normalize({ ...series, videos: undefined });
  const watching = progress(fresh(), full, 1);
  expect(complete(preview, watching)).toBeFalse();
  expect(continuing(preview, watching)).toBeFalse();
  expect(continuing(full, watching, "2026-03-10")).toBeTrue();
  expect(complete(full, progress(watching, full, full.episodes.length))).toBeTrue();
});
test("season changes ignore specials and respect unannounced episodes", () => {
  const t = normalize(series);
  expect(t.episodes.map((e) => e.s)).toEqual([1, 2, 2]);
  const p = progress(fresh(), t, 1);
  expect(continuing(t, p, "2026-03-09")).toBeFalse();
  expect(continuing(t, p, "2026-03-10")).toBeTrue();
  expect(continuing(t, progress(p, t, 2), "2027-01-01")).toBeFalse();
});
test("season labels use the premiere year, including seasons that run into the next year", () => {
  const t = normalize(series);
  t.episodes[2].date = "2027-01-01";
  t.episodes.push({ s: 3, e: 1, date: "" });
  const { label, rows, counts } = seasonGuide(t, 2, 2);
  expect(label(1)).toBe("Season 1 · 2023");
  expect(label(2)).toBe("Season 2 · 2026");
  expect(label(3)).toBe("Season 3");
  expect(rows.map((r) => r.index)).toEqual([1, 2]);
  expect(counts.get(2)?.watched).toBe(1);
});
test("related recommendations explain shared cast and exclude hidden or watched titles", () => {
  const t = normalize({ ...film, cast: ["Actor"] });
  const other = normalize({ ...series, cast: ["Actor"] });
  expect(related(t, [t, other], fresh())[0].reason).toBe("With Actor");
  expect(related(t, [t, other], { ...fresh(), hidden: [other.id] })).toHaveLength(0);
  expect(related(t, [t, other], progress(fresh(), other, 1))).toHaveLength(0);
});
test("episode metadata is available on detail pages without bloating browse records", () => {
  const input: Meta = {
    ...series,
    videos: [
      {
        season: 2,
        episode: 3,
        name: "The Arrival",
        description: "A visitor turns up.",
        thumbnail: "https://example.org/ep.jpg",
        runtime: "43 min",
        rating: "8.2",
        released: "2025-01-09T09:00:00Z",
      },
    ],
  };
  expect(normalize(input).episodes[0]).toEqual({
    s: 2,
    e: 3,
    date: "2025-01-09",
    name: "The Arrival",
    overview: "A visitor turns up.",
    still: "https://example.org/ep.jpg",
    minutes: 43,
    rating: 8.2,
  });
  expect(normalize(input, false).episodes).toEqual([{ s: 2, e: 3, date: "2025-01-09" }]);
});
