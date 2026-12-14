import { test, expect } from "bun:test";
import { filmography, normalizeCredits, mergeCredits } from "../src/filmography";
import { fresh, complete } from "@seenit/core";
const credit = (id: string, kind: string) => ({
  imdb: { value: id },
  kind: { value: "http://www.wikidata.org/entity/" + kind },
  title: { value: "Test" },
  year: { value: "2024" },
});

test("actor credits open existing SeenIt IDs and separate films, television and miniseries", () => {
  const titles = normalizeCredits("A", [
    credit("tt0816692", "Q11424"),
    credit("tt0000001", "Q5398426"),
    credit("tt0000002", "Q1259759"),
    credit("nm0000001", "Q11424"),
  ]);
  expect(titles.map((t) => t.id)).toEqual(["movie-157336", "tv-tt0000001", "tv-tt0000002"]);
  expect(titles[1].cast).toEqual(["A"]);
  expect(titles[1].year).toBe(2024);
});

test("filmography rejects non-item identifiers before making a network request", async () => {
  await expect(filmography("Q1 }", "A", new AbortController().signal)).rejects.toThrow(
    "Invalid Wikidata identifier",
  );
});

test("merged credits keep episode progress and remove duplicates and namesakes", () => {
  const [series, film] = normalizeCredits("A", [
    credit("tt0000001", "Q5398426"),
    credit("tt0000002", "Q11424"),
  ]);
  const tracked = {
    ...series,
    cast: ["B"],
    episodes: [1, 2].map((e) => ({ s: 1, e, date: "2025-01-01" })),
  };
  const sameName = { ...film, castProfiles: { A: { personId: 18 } } };
  const titles = mergeCredits("A", [series, series], [tracked, sameName], "42");
  expect(titles).toEqual([tracked]);
  const p = fresh();
  p.progress[series.id] = { index: 1, minute: 0, at: 0 };
  expect(complete(titles[0], p)).toBeFalse();
  expect(mergeCredits("A", [], [film])).toEqual([film]);
});
