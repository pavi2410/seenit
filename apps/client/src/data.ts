import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { fresh, type Profile, type Title, type Offer } from "@seenit/core";
import { storage } from "./device";
import sample from "./sample.json";
export const url = process.env.EXPO_PUBLIC_API_URL;
export const catalog = sample as Title[];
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
    { name: "seenit-v1", storage: createJSONStorage(() => storage) },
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
      : "Caught up"
    : "Movie";
export const sampleOffer = (id: string, country: string): Offer => {
  const idx = Number(id.split("-")[1]);
  if ([1170608, 1003596].includes(idx)) return { included: [], rent: [], buy: [], url: "" };
  const international = country === "US" ? 5 : country === "IN" ? 2 : 4;
  const provider =
    id === "tv-95396"
      ? 3
      : [1399, 693134, 94997].includes(idx)
        ? international
        : [66732, 79352, 1396, 119051].includes(idx)
          ? 0
          : [0, 1, international][idx % 3];
  return { included: [services[provider]], rent: [], buy: [], url: "" };
};
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url + path, { ...init, credentials: "include" });
  if (!r.ok) throw new Error("Request failed (" + r.status + ")");
  return r.json();
}
