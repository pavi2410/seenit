import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { fresh, type Profile, type Title } from "@seenit/core";
import { storage } from "./device";
import sample from "./sample.json";
export const url = process.env.EXPO_PUBLIC_API_URL;
export const catalog = sample as Title[];
export const useLibraryReady = create(() => false);
export const useLibrary = create<{
  p: Profile;
  extra: Title[];
  set: (change: Partial<Profile>, title?: Title) => void;
}>()(
  persist(
    (set) => ({
      p: fresh(!url),
      extra: [],
      set: (change, title) =>
        set((s) => ({
          p: { ...s.p, ...change },
          extra: title ? [title, ...s.extra.filter((x) => x.id !== title.id)] : s.extra,
        })),
    }),
    {
      name: "seenit-v1",
      // Release the startup screen even when local storage is unavailable.
      onRehydrateStorage: () => () => useLibraryReady.setState(true),
      storage: createJSONStorage(() => storage),
      // A series can have thousands of episode summaries. Persist only its tracking data.
      partialize: ({ p, extra }) => ({
        p,
        extra: extra.map((t) =>
          t.series ? { ...t, episodes: t.episodes.map(({ s, e, date }) => ({ s, e, date })) } : t,
        ),
      }),
    },
  ),
);
export const countries: Record<string, string> = {
  IN: "India",
  US: "United States",
  GB: "United Kingdom",
  CA: "Canada",
  AU: "Australia",
  SG: "Singapore",
  DE: "Germany",
  FR: "France",
  JP: "Japan",
  BR: "Brazil",
  KR: "South Korea",
  AE: "United Arab Emirates",
};
export const genres = [
  "Action",
  "Adventure",
  "Drama",
  "Comedy",
  "Thriller",
  "Sci-Fi",
  "Romance",
  "Mystery",
  "Fantasy",
  "Crime",
  "Horror",
  "Animation",
];
export const languages = [
  "English",
  "Hindi",
  "Tamil",
  "Telugu",
  "Malayalam",
  "Korean",
  "Japanese",
  "Spanish",
  "Persian",
];
export const services = [
  "Netflix",
  "Prime Video",
  "JioHotstar",
  "Apple TV",
  "Disney+",
  "HBO Max",
  "Hulu",
  "Sony LIV",
  "ZEE5",
  "Paramount+",
];
export const toggle = (list: string[], id: string) =>
  list.includes(id) ? list.filter((v) => v !== id) : [...list, id];
export const time = (min: number) =>
  !min
    ? "Movie"
    : min > 59
      ? Math.floor(min / 60) + "h " + (min % 60 ? (min % 60) + "m" : "")
      : min + "m";
export const stamp = (n: number) =>
  new Date(n).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export const dateLabel = (day: string) =>
  new Date(day + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export const label = (t: Title, i: number) =>
  t.series
    ? t.episodes[i]
      ? "S" + t.episodes[i].s + " E" + t.episodes[i].e
      : t.episodes.length
        ? "Caught up"
        : "Series"
    : "Movie";
export const episodeLabel = (t: Title, i: number) =>
  t.episodes[i] ? "Season " + t.episodes[i].s + ", episode " + t.episodes[i].e : label(t, i);
// Position within the current season, used by progress bars.
export function seasonProgress(t: Title, i: number) {
  const ep = t.episodes[i];
  if (!ep) return;
  const season = t.episodes.filter((x) => x.s === ep.s);
  return { total: season.length, seen: season.indexOf(ep) };
}
export const clock = (n: number) =>
  new Date(n).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url + path, { ...init, credentials: "include" });
  if (!r.ok) throw new Error("Request failed (" + r.status + ")");
  return r.json();
}
