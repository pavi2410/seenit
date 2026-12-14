import type { Title, Offer, Episode, ActorProfile } from "@seenit/core";
import { z } from "zod";
import { localDay } from "@seenit/core";
const cache = new Map<string, { expires: number; result: Promise<unknown> }>();
async function get<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const token = process.env.TMDB_TOKEN;
  if (!token) throw Error("TMDB_TOKEN is missing");
  const found = cache.get(path);
  if (found && found.expires > Date.now()) return found.result as Promise<T>;
  if (cache.size >= 1000) cache.delete(cache.keys().next().value!);
  const result = fetch("https://api.themoviedb.org/3/" + path, {
    headers: { Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(12000),
  })
    .then(async (res) => {
      if (!res.ok) throw Error("TMDB returned " + res.status);
      return schema.parse(await res.json());
    })
    .catch((error) => {
      cache.delete(path);
      throw error;
    });
  cache.set(path, { expires: Date.now() + 900000, result });
  return result;
}
const provider = z.object({ provider_name: z.string() });
const offers = z.object({
  results: z.record(
    z.string(),
    z.object({
      link: z.string().optional(),
      flatrate: provider.array().optional(),
      rent: provider.array().optional(),
      buy: provider.array().optional(),
    }),
  ),
});
function normalize(name: string) {
  return name.replace(/^Amazon Prime Video$/, "Prime Video").replace(/^Apple TV\+$/, "Apple TV");
}
export function extract(o: z.infer<typeof offers> | undefined, country: string): Offer {
  const row = o?.results[country];
  const names = (k: "flatrate" | "rent" | "buy") =>
    row?.[k]?.map((x) => normalize(x.provider_name)) ?? [];
  return {
    included: names("flatrate"),
    rent: names("rent"),
    buy: names("buy"),
    url: row?.link ?? "",
  };
}
const name = z.object({ name: z.string() });
const record = z.object({
  title: z.string().optional(),
  name: z.string().optional(),
  id: z.number(),
  media_type: z.string().optional(),
  release_date: z.string().nullish(),
  first_air_date: z.string().nullish(),
  overview: z.string().nullish(),
  vote_average: z.number().nullish(),
  poster_path: z.string().nullish(),
  backdrop_path: z.string().nullish(),
  original_language: z.string().optional(),
  belongs_to_collection: z.object({ id: z.number() }).nullish(),
  genres: name.array().optional(),
  runtime: z.number().nullish(),
  episode_run_time: z.number().array().optional(),
  credits: z
    .object({
      cast: name
        .extend({
          id: z.number().optional(),
          profile_path: z.string().nullish(),
          character: z.string().nullish(),
        })
        .array(),
      crew: name.extend({ job: z.string() }).array(),
    })
    .optional(),
  videos: z
    .object({ results: z.object({ key: z.string(), site: z.string(), type: z.string() }).array() })
    .optional(),
  seasons: z
    .object({
      season_number: z.number(),
      episode_count: z.number(),
      air_date: z.string().nullish(),
    })
    .array()
    .optional(),
  next_episode_to_air: z
    .object({
      season_number: z.number(),
      episode_number: z.number(),
      air_date: z.string().nullish(),
    })
    .nullish(),
  "watch/providers": offers.optional(),
});
type Entry = z.infer<typeof record>;
export function normalizeTitle(m: Entry, series: boolean): Title {
  const date = (series ? m.first_air_date : m.release_date) || "";
  const image = (path?: string | null, size = "w500") =>
    path ? "https://image.tmdb.org/t/p/" + size + path : "";
  const cast = m.credits?.cast.slice(0, 10) ?? [];
  const episodes: Episode[] = [];
  for (const season of m.seasons ?? []) {
    if (!season.season_number) continue;
    for (let i = 1; i <= season.episode_count; i++) {
      const next = m.next_episode_to_air;
      const future =
        next && next.season_number === season.season_number && i >= next.episode_number;
      const air = future ? (i === next.episode_number ? next.air_date : null) : season.air_date;
      episodes.push({ s: season.season_number, e: i, date: air || "" });
    }
  }
  const lang = m.original_language || "en";
  return {
    id: (series ? "tv-" : "movie-") + m.id,
    name: m.title ?? m.name ?? "",
    collectionId: m.belongs_to_collection?.id,
    year: Number(date.slice(0, 4)),
    date,
    series,
    lang: new Intl.DisplayNames(["en"], { type: "language" }).of(lang) ?? lang,
    genres:
      m.genres?.map((x) =>
        x.name.replace("Science Fiction", "Sci-Fi").replace("Sci-Fi & Fantasy", "Sci-Fi"),
      ) ?? [],
    cast: cast.map((x) => x.name),
    castProfiles: Object.fromEntries(
      cast.map((x) => [
        x.name,
        {
          personId: x.id,
          photo: image(x.profile_path, "w185"),
          character: x.character || undefined,
        },
      ]),
    ),
    director: m.credits?.crew.find((x) => x.job === "Director")?.name ?? "",
    minutes: m.runtime || m.episode_run_time?.[0] || 0,
    rating: m.vote_average?.toFixed(1) ?? "",
    overview: m.overview || "",
    image: image(m.backdrop_path, "w1280") || image(m.poster_path),
    poster: image(m.poster_path),
    episodes,
    trailer: m.videos?.results.find((x) => x.site === "YouTube" && x.type === "Trailer")?.key ?? "",
  };
}
export async function detail(id: string, country: string, season?: number) {
  if (!/^(tv|movie)-(?:\d{1,10}|tt\d{5,12})$/.test(id)) throw Error("Invalid title id");
  const [kind, key] = id.split("-");
  let path = id.replace("-", "/");
  if (key.startsWith("tt")) {
    const hit = z.object({ id: z.number() }).array();
    const ids = await get(
      "find/" + key + "?external_source=imdb_id",
      z.object({ movie_results: hit, tv_results: hit }),
    );
    const found = (kind === "tv" ? ids.tv_results : ids.movie_results)[0];
    if (!found) throw Error("No TMDB match");
    path = kind + "/" + found.id;
  }
  const m = await get(path + "?append_to_response=credits,videos,watch/providers", record);
  const title = normalizeTitle(m, id.startsWith("tv-"));
  title.id = id;
  let listing = m["watch/providers"];
  if (title.series && season) {
    const base = path + "/season/" + season;
    const [schedule, providers] = await Promise.all([
      get(
        base,
        z.object({
          episodes: z
            .object({
              episode_number: z.number(),
              air_date: z.string().nullish(),
              name: z.string().nullish(),
              overview: z.string().nullish(),
              runtime: z.number().nullish(),
              still_path: z.string().nullish(),
              vote_average: z.number().nullish(),
            })
            .array(),
        }),
      ),
      get(base + "/watch/providers", offers),
    ]);
    listing = providers;
    const byNumber = new Map(schedule.episodes.map((ep) => [ep.episode_number, ep]));
    for (const ep of title.episodes) {
      if (ep.s !== season) continue;
      const source = byNumber.get(ep.e);
      ep.date = source?.air_date ?? "";
      ep.name = source?.name ?? undefined;
      ep.minutes = source?.runtime || undefined;
      ep.rating = source?.vote_average || undefined;
      ep.overview = source?.overview || undefined;
      ep.still = source?.still_path
        ? "https://image.tmdb.org/t/p/w780" + source.still_path
        : undefined;
    }
  }
  return { title, offer: extract(listing, country) };
}
const list = z.object({ results: record.array() });
export async function catalog(country: string, q: string) {
  const today = localDay();
  const paths = q
    ? ["search/multi?query=" + encodeURIComponent(q)]
    : [
        "trending/all/week",
        "discover/movie?with_original_language=hi&region=" + country,
        "discover/movie?primary_release_date.gte=" + today + "&region=" + country,
        "discover/tv?first_air_date.gte=" + today,
        "discover/tv?with_origin_country=IN",
      ];
  const results = await Promise.all(paths.map((path) => get(path, list)));
  const ids = [
    ...new Set(
      results.flatMap((value, i) =>
        value.results
          .filter((t) => t.poster_path && t.media_type !== "person")
          .slice(0, q ? 14 : i === 0 ? 9 : 4)
          .map((t) => (t.media_type || (i > 2 ? "tv" : "movie")) + "-" + t.id),
      ),
    ),
  ];
  const person =
    q &&
    results[0].results.find(
      (x) => x.media_type === "person" && x.name?.toLowerCase() === q.toLowerCase(),
    );
  if (person) {
    const credits = await get(
      "person/" + person.id + "/combined_credits",
      z.object({ cast: record.array(), crew: record.array() }),
    );
    const roles = [...credits.cast, ...credits.crew]
      .filter((m) => m.poster_path && ["movie", "tv"].includes(m.media_type ?? ""))
      .sort((a, b) => (b.vote_average ?? 0) - (a.vote_average ?? 0));
    ids.unshift(...roles.slice(0, 18).map((m) => m.media_type + "-" + m.id));
  }
  const entries = [];
  for (let i = 0; i < ids.length; i += 5) {
    const chunk = await Promise.all(
      ids.slice(i, i + 5).map((id) => detail(id, country).catch(() => null)),
    );
    for (const v of chunk) if (v) entries.push(v);
  }
  if (ids.length && !entries.length) throw Error("Failed to load title data");
  return {
    titles: entries.map((x) => x.title),
    offers: Object.fromEntries(entries.map((x) => [x.title.id, x.offer])),
    services: [...new Set(entries.flatMap((x) => x.offer.included))],
  };
}

export async function collection(id: number) {
  const group = await get(
    "collection/" + id,
    z.object({ name: z.string(), parts: record.array() }),
  );
  const titles = group.parts
    .map((m) => normalizeTitle(m, false))
    .sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  return { name: group.name, titles };
}

const person = z.object({
  name: z.string(),
  biography: z.string().nullish(),
  profile_path: z.string().nullish(),
  combined_credits: z.object({
    cast: record
      .extend({ character: z.string().nullish(), popularity: z.number().nullish() })
      .array(),
  }),
});

export async function actorProfile(id: number): Promise<ActorProfile> {
  const actor = await get("person/" + id + "?append_to_response=combined_credits", person);
  const titles = actor.combined_credits.cast
    .filter((t) => (t.media_type === "movie" || t.media_type === "tv") && t.poster_path)
    .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
    .map((m) =>
      normalizeTitle(
        {
          ...m,
          credits: {
            crew: [],
            cast: [
              { id, name: actor.name, character: m.character, profile_path: actor.profile_path },
            ],
          },
        },
        m.media_type === "tv",
      ),
    );
  return {
    biography: actor.biography || "",
    photo: actor.profile_path ? "https://image.tmdb.org/t/p/w500" + actor.profile_path : "",
    titles,
  };
}
