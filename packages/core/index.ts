export type Episode = {
  s: number;
  e: number;
  date: string;
  name?: string;
  overview?: string;
  still?: string;
  minutes?: number;
  rating?: number;
};
export type Title = {
  id: string;
  name: string;
  year: number;
  series: boolean;
  date: string;
  lang: string;
  origin?: string;
  collectionId?: number;
  genres: string[];
  cast: string[];
  castProfiles?: Record<string, { personId?: number; photo?: string; character?: string }>;
  director: string;
  minutes: number;
  rating: string;
  overview: string;
  poster: string;
  image: string;
  trailer: string;
  episodes: Episode[];
};
export type ActorProfile = {
  biography: string;
  photo: string;
  titles: Title[];
};
export type Offer = { included: string[]; rent: string[]; buy: string[]; url: string };
export type Profile = {
  country: string;
  services: string[];
  genres: string[];
  languages: string[];
  format: string;
  only: boolean;
  saved: string[];
  queue: string[];
  liked: string[];
  hidden: string[];
  actors: string[];
  following: string[];
  paused: string[];
  progress: Record<string, { index: number; minute: number; at: number }>;
  plans: Record<string, number>;
  immersive: boolean;
  sample: boolean;
};
export function fresh(sample = false): Profile {
  const profile: Profile = {
    country: "IN",
    services: [],
    genres: [],
    languages: [],
    format: "Both",
    only: false,
    saved: [],
    queue: [],
    liked: [],
    hidden: [],
    actors: [],
    following: [],
    paused: [],
    progress: {},
    plans: {},
    immersive: true,
    sample,
  };
  if (sample) {
    profile.liked = ["movie-438631"];
    profile.queue = ["movie-534780", "movie-27205"];
    const now = Date.now();
    ["tv-95396", "tv-1399", "movie-157336", "tv-79352", "tv-66732"].forEach(
      (id, i) =>
        (profile.progress[id] = {
          index: [4, 11, 0, 3, 8][i],
          minute: 0,
          at: now - i * 1000,
        }),
    );
  }
  return profile;
}
export const localDay = (time = Date.now()) => {
  const d = new Date(time);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
export function next(t: Title, p: Profile) {
  return t.episodes[p.progress[t.id]?.index ?? 0];
}
export function complete(t: Title, p: Profile) {
  const at = p.progress[t.id];
  // Search previews can have progress but no episode list yet.
  return !!at && at.index > 0 && (!t.series || (t.episodes.length > 0 && !next(t, p)));
}
export function continuing(t: Title, p: Profile, day = localDay()) {
  return (
    !!p.progress[t.id] &&
    !complete(t, p) &&
    !p.paused.includes(t.id) &&
    (!t.series || (!!next(t, p)?.date && next(t, p).date <= day))
  );
}
export function progress(p: Profile, t: Title, index: number, minute = 0): Profile {
  const plans = { ...p.plans };
  if (index > (p.progress[t.id]?.index ?? 0)) delete plans[t.id];
  const last = t.series ? t.episodes.length : 1;
  const finished = index >= last;
  return {
    ...p,
    plans,
    progress: { ...p.progress, [t.id]: { index, minute, at: Date.now() } },
    paused: p.paused.filter((x) => x !== t.id),
    queue: finished ? p.queue.filter((x) => x !== t.id) : p.queue,
    saved: finished ? p.saved.filter((x) => x !== t.id) : p.saved,
  };
}
export function rank(items: Title[], p: Profile, now = Date.now()) {
  const actors = new Map<string, number>();
  const genres = new Map<string, number>();
  for (const t of items) {
    const rec = p.progress[t.id];
    const weight =
      (p.liked.includes(t.id) ? 5 : 0) +
      (p.saved.includes(t.id) || p.queue.includes(t.id) ? 1 : 0) +
      (rec ? 0.4 + 2 * Math.exp(-Math.max(now - rec.at, 0) / 604800000) : 0);
    if (!weight) continue;
    for (const [i, a] of t.cast.entries())
      actors.set(a, (actors.get(a) ?? 0) + weight / (1 + i * 0.4));
    for (const g of t.genres) genres.set(g, (genres.get(g) ?? 0) + weight);
  }
  return items
    .filter(
      (t) =>
        !p.hidden.includes(t.id) &&
        !p.progress[t.id] &&
        !p.liked.includes(t.id) &&
        !!t.date &&
        t.date <= localDay(now),
    )
    .map((t) => {
      const top = t.cast
        .map((actor) => ({
          actor,
          score: p.actors.includes(actor) ? 12 : (actors.get(actor) ?? 0),
        }))
        .sort((a, b) => b.score - a.score)[0];
      const matches = t.genres.filter((g) => p.genres.includes(g));
      const score =
        (top?.score ?? 0) * 2 +
        matches.length * 6 +
        t.genres.reduce((a, g) => a + Math.min(4, (genres.get(g) ?? 0) * 0.3), 0) +
        (p.languages.includes(t.lang) ? 6 : 0) +
        (p.format === (t.series ? "Series" : "Movies") ? 8 : 0) +
        Number(t.rating || 6) * 0.4;
      return {
        t,
        score,
        reason:
          top && top.score >= 2
            ? "More with " + top.actor
            : matches.length
              ? "For fans of " + matches[0]
              : p.languages.includes(t.lang)
                ? "In " + t.lang
                : t.genres[0]
                  ? t.genres[0] + " pick"
                  : "Top rated",
      };
    })
    .sort((a, b) => b.score - a.score);
}

// Relate titles using catalogue credits, without generating recommendations per title.
export function related(title: Title, items: Title[], profile: Profile) {
  return items
    .filter(
      (t) =>
        t.id !== title.id &&
        !profile.hidden.includes(t.id) &&
        !profile.progress[t.id] &&
        !profile.liked.includes(t.id),
    )
    .map((t) => {
      const actor = t.cast.find((a) => title.cast.includes(a));
      const shared = t.genres.filter((g) => title.genres.includes(g));
      const director = title.director && t.director === title.director;
      const score =
        (actor ? 5 : 0) +
        (director ? 6 : 0) +
        shared.length +
        Number(!!t.lang && t.lang === title.lang) * 0.5;
      return {
        t,
        score,
        reason: director
          ? "Directed by " + title.director
          : actor
            ? "With " + actor
            : shared.slice(0, 2).join(" and "),
      };
    })
    .filter((r) => r.score >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}
