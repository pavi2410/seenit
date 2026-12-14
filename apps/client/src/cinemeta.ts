import type { Title, Episode } from "@seenit/core";
import sample from "./sample.json";

// Keep the existing identifiers for titles that people tracked before live search.
const legacy = new Map(sample.map((t) => [t.poster.match(/tt\d+/)?.[0], t as Title]));
const root = "https://v3-cinemeta.strem.io/";
export type Meta = {
  type: "movie" | "series";
  id: string;
  name: string;
  released?: string;
  year?: string;
  releaseInfo?: string;
  cast?: string[];
  genre?: string[];
  genres?: string[];
  director?: string[];
  runtime?: string;
  poster?: string;
  background?: string;
  description?: string;
  imdbRating?: string;
  language?: string;
  country?: string;
  trailers?: { source: string; type: string }[];
  videos?: {
    name?: string;
    overview?: string;
    description?: string;
    thumbnail?: string;
    rating?: string | number;
    runtime?: string | number;
    season: number;
    episode?: number;
    number?: number;
    released?: string;
    firstAired?: string;
  }[];
};
export function imdb(id: string) {
  return (
    id.split("-")[1]?.match(/^tt\d+$/)?.[0] ||
    sample.find((t) => t.id === id)?.poster.match(/tt\d+/)?.[0]
  );
}
export function normalize(m: Meta, withDetails = true): Title {
  const known = legacy.get(m.id);
  const series = m.type === "series";
  const year = parseInt(m.year || m.releaseInfo || m.released || "") || 0;
  const episodes: Episode[] = [];
  if (series) {
    for (const v of m.videos ?? []) {
      const e = v.episode ?? v.number;
      if (v.season > 0 && e && e > 0)
        episodes.push({
          s: v.season,
          e,
          date: (v.released || v.firstAired || "").slice(0, 10),
          ...(withDetails
            ? {
                name: v.name,
                overview: v.overview || v.description,
                still: v.thumbnail,
                minutes: parseInt(String(v.runtime)) || undefined,
                rating: Number(v.rating) || undefined,
              }
            : {}),
        });
    }
    episodes.sort((a, b) => a.s - b.s || a.e - b.e);
  }
  if (known && !m.description && !episodes.length) return known;
  const poster = m.poster || known?.poster || "";
  return {
    id: known?.id ?? (series ? "tv-" : "movie-") + m.id,
    name: m.name,
    year,
    series,
    date: m.released?.slice(0, 10) || known?.date || "",
    lang: known?.lang || m.language?.split(",")[0] || "",
    origin: m.country?.split(",")[0],
    genres: m.genres || m.genre || known?.genres || [],
    cast: m.cast || known?.cast || [],
    director: m.director?.[0] || known?.director || "",
    minutes: parseInt(m.runtime || "") || known?.minutes || 0,
    rating: m.imdbRating || known?.rating || "",
    overview: m.description || known?.overview || "",
    poster,
    image: m.background || poster,
    trailer: m.trailers?.find((v) => v.type === "Trailer")?.source || known?.trailer || "",
    episodes: episodes.length ? episodes : known?.episodes || [],
  };
}
async function request(path: string, signal: AbortSignal) {
  const response = await fetch(root + path + ".json", { signal });
  if (!response.ok) throw Error("Catalogue request failed");
  return response.json();
}
// Reuse the same metadata across search filters, library refreshes and title routes.
const details = new Map<string, { t: Title; expires: number }>();
export async function lookup(id: string, signal: AbortSignal): Promise<Title> {
  const cached = details.get(id);
  if (cached && cached.expires > Date.now()) return cached.t;
  const [kind] = id.split("-");
  const key = imdb(id);
  if (!key || !/^tt\d{5,12}$/.test(key)) throw Error("Invalid IMDb ID");
  const { meta } = await request("meta/" + (kind === "tv" ? "series/" : "movie/") + key, signal);
  if (meta?.id !== key || !meta.name || meta.type !== (kind === "tv" ? "series" : "movie"))
    throw Error("Title not found");
  const t = { ...normalize(meta), id };
  if (details.size >= 120) details.delete(details.keys().next().value!);
  details.set(id, { t, expires: Date.now() + 15 * 60 * 1000 });
  return t;
}
export async function discover(query: string, offset: number, signal: AbortSignal) {
  if (/^tt\d{5,12}$/i.test(query)) {
    const key = query.toLowerCase();
    const rows = await Promise.allSettled(
      ["movie", "tv"].map((kind) => lookup(kind + "-" + key, signal)),
    );
    const titles = rows.flatMap((row) => (row.status === "fulfilled" ? [row.value] : []));
    return { titles: titles.map((t) => legacy.get(key) ?? t), more: false, partial: false };
  }
  const suffix = query ? "/search=" + encodeURIComponent(query) : offset ? "/skip=" + offset : "";
  const results = await Promise.allSettled(
    ["movie", "series"].map(async (kind) => {
      const { metas } = await request("catalog/" + kind + "/top" + suffix, signal);
      if (!Array.isArray(metas)) throw Error("Invalid catalogue response");
      return (metas as Meta[])
        .filter((m) => m.name && /^tt\d{5,12}$/.test(m.id))
        .map((m) => normalize(m, false));
    }),
  );
  if (results.every((r) => r.status === "rejected")) throw Error("Catalogue unavailable");
  const [movies, series] = results.map((r) => (r.status === "fulfilled" ? r.value : []));
  const titles: Title[] = [];
  for (let i = 0; i < Math.max(movies.length, series.length); i++) {
    if (movies[i]) titles.push(movies[i]);
    if (series[i]) titles.push(series[i]);
  }
  return {
    titles,
    more: !query && Math.max(movies.length, series.length) >= 50,
    partial: results.some((r) => r.status === "rejected"),
  };
}
