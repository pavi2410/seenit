import { useEffect, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { continuing, localDay, type Offer, type Title } from "@seenit/core";
import { useCatalog, useHealth } from "./actions";
import { discover, imdb, lookup } from "./cinemeta";
import { api, catalog, label, stamp, useLibrary } from "./data";
import { snapshots } from "./device";

// Every mounted tab reads the same plans. Update the native widgets once per change.
let widgets = "";
function publish(next: string, week: string) {
  if (widgets === next + week) return;
  widgets = next + week;
  snapshots(next, week);
}

// Resolve ids a few at a time and drop the ones a provider cannot return.
async function resolve<T, R>(list: T[], load: (item: T) => Promise<R>, signal?: AbortSignal) {
  const found: R[] = [];
  for (let i = 0; i < list.length && !signal?.aborted; i += 4) {
    const batch = await Promise.all(list.slice(i, i + 4).map((x) => load(x).catch(() => null)));
    for (const item of batch) if (item) found.push(item);
  }
  return found;
}

export type Release = { t: Title; date: string; name: string };

export function useTitles({
  term = "",
  actor = "",
  detailed = false,
  checked = 8,
}: {
  term?: string;
  actor?: string;
  // Search returns short records. Resolve details only when filtering needs them.
  detailed?: boolean;
  checked?: number;
} = {}) {
  const { p, extra } = useLibrary();
  const [today, setToday] = useState(localDay());
  useEffect(() => {
    const t = setInterval(() => setToday(localDay()), 60000);
    return () => clearInterval(t);
  }, []);
  const health = useHealth();
  const connected = !!health.data?.catalog;
  const byId = /^tt\d{5,12}$/i.test(term);
  const remote = useCatalog(p.country, actor || term, connected && !byId);
  const live = remote.data;
  const browse = useInfiniteQuery({
    queryKey: ["cinemeta", term],
    enabled: !connected || byId || remote.isError,
    queryFn: ({ pageParam, signal }) => discover(term, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (last, _, offset) => (last.more ? offset + 50 : undefined),
    staleTime: 1000 * 60 * 20,
  });
  const results = browse.data?.pages.flatMap((page) => page.titles) ?? [];
  const tracked = [
    ...new Set([
      ...p.following,
      ...p.queue,
      ...p.saved,
      ...p.liked,
      ...p.hidden,
      ...Object.keys(p.progress),
    ]),
  ].sort();
  const trackedTitles = useQuery({
    queryKey: ["tracked", p.country, tracked],
    enabled: connected && tracked.length > 0,
    queryFn: () =>
      resolve(tracked, (id) =>
        api<{ title: Title; offer: Offer }>("/title/" + id + "?country=" + p.country),
      ),
  });
  const trackedData = trackedTitles.data ?? [];
  const missing = tracked.filter(
    (id) =>
      !!imdb(id) &&
      ((!extra.some((t) => t.id === id && !!t.overview) && !catalog.some((t) => t.id === id)) ||
        // A saved series can gain episodes or whole seasons after it was first opened.
        (id.startsWith("tv-") && (p.following.includes(id) || p.progress[id]))),
  );
  const recovered = useQuery({
    queryKey: ["restored", missing, today],
    staleTime: 3600000,
    enabled: !connected && !!missing.length,
    queryFn: ({ signal }) => resolve(missing, (id) => lookup(id, signal), signal),
  });
  const needDetails = detailed && !!term && !live;
  const hydrate = useQuery<Title[]>({
    queryKey: ["filter-details", term, checked],
    enabled: needDetails && !!results.length,
    placeholderData: (previous, old) => (old?.queryKey[1] === term ? previous : undefined),
    queryFn: ({ signal }) =>
      resolve(
        results.slice(0, checked).filter((t) => !t.overview),
        (t) => lookup(t.id, signal),
        signal,
      ),
  });
  const items = [
    ...new Map(
      [
        ...(live?.titles ?? results),
        ...catalog.filter(
          (t) => (!live || tracked.includes(t.id)) && !results.some((item) => item.id === t.id),
        ),
        ...extra.filter(
          (t) =>
            !live?.titles.some((item) => item.id === t.id) &&
            !results.some((item) => item.id === t.id && item.overview),
        ),
        ...(hydrate.data ?? []),
        ...(recovered.data ?? []),
        ...trackedData.map((x) => x.title),
      ].map((t) => [t.id, t]),
    ).values(),
  ];
  const offers = (t: Title) =>
    connected
      ? (live?.offers[t.id] ?? trackedData.find((x) => x.title.id === t.id)?.offer)
      : undefined;
  const matches = (t: Title) =>
    !connected ||
    !p.only ||
    !p.services.length ||
    !!offers(t)?.included.some((s) => p.services.includes(s));
  const planned = items.filter((t) => p.plans[t.id]).sort((a, b) => p.plans[a.id] - p.plans[b.id]);
  const watching = items
    .filter((t) => continuing(t, p))
    .sort((a, b) => p.progress[b.id].at - p.progress[a.id].at);
  const releases: Release[] = items
    .flatMap((t) => [
      ...(t.date > today ? [{ t, date: t.date, name: "Premiere" }] : []),
      ...t.episodes
        .filter((ep) => ep.date > today && t.date <= today)
        .slice(0, 1)
        .map((ep) => ({
          t,
          date: ep.date,
          name:
            ep.e === 1 ? "Season " + ep.s + " premiere" : "Season " + ep.s + ", episode " + ep.e,
        })),
    ])
    .sort((a, b) => a.date.localeCompare(b.date));

  const next = watching[0];
  const first = next
    ? next.name + " · " + label(next, p.progress[next.id].index)
    : "Pick something to watch";
  const week =
    planned
      .filter((t) => p.plans[t.id] > Date.now() && p.plans[t.id] < Date.now() + 604800000)
      .slice(0, 3)
      .map((t) => stamp(p.plans[t.id]) + " · " + t.name)
      .join("\n") || "No plans this week";
  useEffect(() => publish(first, week), [first, week]);

  return {
    p,
    today,
    items,
    allowed: items.filter(matches),
    matches,
    hits: new Set((live?.titles ?? results).map((t) => t.id)),
    planned,
    watching,
    releases,
    tracked,
    browse,
    needDetails,
    unchecked: results.length > checked,
    hydrating: hydrate.isFetching,
    loading: remote.isLoading || browse.isLoading || health.isLoading,
    restoring:
      trackedTitles.isLoading || recovered.isLoading || (!!tracked.length && health.isLoading),
    paused: browse.isPaused || remote.isPaused,
    unavailable: health.isError || remote.isError,
    source: live
      ? "Titles from TMDB and JustWatch"
      : browse.data
        ? "Titles from Cinemeta"
        : "Saved titles",
  };
}
export type Titles = ReturnType<typeof useTitles>;
