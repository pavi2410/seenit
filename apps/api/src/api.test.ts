import { test, expect } from "bun:test";
import { changes, releaseDay } from "./worker";
import { extract, normalizeTitle } from "./tmdb";
test("cast names stay in billing order with optional headshots and characters", () => {
  const title = normalizeTitle(
    {
      id: 1,
      credits: {
        crew: [],
        cast: [
          { name: "Lee", profile_path: null },
          { name: "Ada", id: 42, profile_path: "/portrait.jpg", character: "Captain" },
        ],
      },
    },
    false,
  );
  expect(title.cast).toEqual(["Lee", "Ada"]);
  expect(title.castProfiles?.Lee.photo).toBeFalsy();
  expect(title.castProfiles?.Ada).toEqual({
    personId: 42,
    photo: "https://image.tmdb.org/t/p/w185/portrait.jpg",
    character: "Captain",
  });
});
test("a date announcement and a local subscription listing are independent", () => {
  const past = { season: 1, services: ["Netflix"], date: "2025-01-01" };
  const next = { season: 2, services: [], date: "2027-01-01" };
  expect(changes("Show", undefined, past, [], "2026-12-01")).toEqual([]);
  expect(changes("Show", past, next, [], "2026-12-01")).toEqual([
    "Show · Season 2 releases 2027-01-01",
  ]);
  expect(
    changes(
      "Show",
      { ...next, checkedOn: "2027-01-01" },
      { ...next, services: ["Netflix", "Prime Video"] },
      ["Netflix"],
      "2027-01-01",
    ),
  ).toEqual(["Show · Season 2 is listed on Netflix"]);
});
test("filters offers by country and purchase type", () => {
  const listings = {
    results: {
      IN: { flatrate: [{ provider_name: "Amazon Prime Video" }] },
      US: { rent: [{ provider_name: "Apple TV" }] },
    },
  };
  expect(extract(listings, "IN").included).toEqual(["Prime Video"]);
  expect(extract(listings, "US").included).toEqual([]);
});
test("preserves the next episode date and ignores specials", () => {
  const t = normalizeTitle(
    {
      id: 123,
      seasons: [
        { season_number: 0, episode_count: 1 },
        { season_number: 1, episode_count: 2, air_date: "2026-01-01" },
      ],
      next_episode_to_air: { season_number: 1, episode_number: 2, air_date: "2027-01-01" },
    },
    true,
  );
  expect(t.episodes).toHaveLength(2);
  expect(t.episodes[1].date).toBe("2027-01-01");
});

test("the same season gets a premiere alert once even when the date and listings are unchanged", () => {
  const now = new Date("2026-12-31T20:00:00Z");
  expect(releaseDay("IN", now)).toBe("2027-01-01");
  expect(releaseDay("US", now)).toBe("2026-12-31");
  const listing = { season: 2, services: ["Netflix", "Prime Video"], date: "2027-01-01" };
  const check = (checkedOn: string) =>
    changes("Show", { ...listing, checkedOn }, listing, ["Netflix"], releaseDay("IN", now));
  expect(check("2026-12-31")).toEqual(["Show · Season 2 premieres today · Listed on Netflix"]);
  expect(check("2027-01-01")).toEqual([]);
  expect(changes("Show", listing, listing, [], "2026-12-31")).toEqual([]);
  expect(changes("Show", listing, listing, [], "2027-01-02")).toEqual([]);
});
