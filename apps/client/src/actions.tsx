import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { progress, type Profile, type Title, type Offer } from "@seenit/core";
import { api, toggle, url, useLibrary } from "./data";
import { cancel, remind } from "./device";
import { Button, T, open, row } from "./ui";
import { aisle, line } from "./tokens";
export function useHealth() {
  return useQuery({
    queryKey: ["api-health"],
    queryFn: () => api<{ catalog: boolean }>("/health"),
    enabled: !!url,
    retry: false,
  });
}
type Remote = { titles: Title[]; offers: Record<string, Offer>; services: string[] };
export function useCatalog(country: string, query: string, enabled: boolean) {
  return useQuery({
    queryKey: ["titles", country, query],
    enabled,
    queryFn: ({ signal }) =>
      api<Remote>("/catalog?country=" + country + "&q=" + encodeURIComponent(query), { signal }),
  });
}
export function useActions() {
  const { bottom } = useSafeAreaInsets();
  const { p, set } = useLibrary();
  const cache = useQueryClient();
  const [message, announce] = useState<{ text: string; undo?: () => void }>();
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => announce(undefined), message.undo ? 6000 : 2600);
    return () => clearTimeout(timer);
  }, [message]);
  const note = (text: string, undo?: () => void) => announce({ text, undo });
  function show(t: Title, plan = false) {
    cache.setQueryData(["preview", t.id], t);
    router.push({ pathname: "/title/[id]", params: { id: t.id, ...(plan ? { plan: "1" } : {}) } });
  }
  function queue(t: Title) {
    const removing = p.queue.includes(t.id);
    const plans = { ...p.plans };
    if (removing) {
      delete plans[t.id];
      void cancel(t.id);
    }
    set({ queue: toggle(p.queue, t.id), plans }, t);
    note(removing ? "Removed from queue" : "Added to queue");
  }
  function save(t: Title) {
    set({ saved: toggle(p.saved, t.id) }, t);
    note(p.saved.includes(t.id) ? "Removed from library" : "Saved to library");
  }
  function trailer(t: Title) {
    open(
      t.trailer
        ? "https://www.youtube.com/watch?v=" + encodeURIComponent(t.trailer)
        : "https://www.youtube.com/results?search_query=" +
            encodeURIComponent(t.name + " " + t.year + " official trailer"),
    );
  }
  function record(t: Title, index: number) {
    const id = t.id;
    const patch = progress(p, t, index);
    const plan = p.plans[id];
    if (plan && !patch.plans[id]) void cancel(id);
    set(patch, t);
    const ep = t.episodes[index - 1];
    const text =
      index < (p.progress[id]?.index ?? 0)
        ? "Updated episode progress"
        : index === 0
          ? "Started watching"
          : ep
            ? "Watched season " + ep.s + ", episode " + ep.e
            : "Marked as watched";
    note(text, () => {
      const now = useLibrary.getState().p;
      const restore: Partial<Profile> = {};
      const entries = { ...now.progress };
      if (p.progress[id]) entries[id] = p.progress[id];
      else delete entries[id];
      restore.progress = entries;
      for (const k of ["queue", "saved", "paused"] as const) {
        if (p[k].includes(id) && !now[k].includes(id)) {
          const list = now[k].slice();
          list.splice(p[k].indexOf(id), 0, id);
          restore[k] = list;
        }
      }
      if (plan && !now.plans[id]) {
        restore.plans = { ...now.plans, [id]: plan };
        if (plan > Date.now()) void remind(id, "Time to watch " + t.name, plan).catch(() => false);
      }
      set(restore, t);
    });
  }
  const toast = message && (
    <View
      accessibilityLiveRegion="polite"
      style={{
        ...row,
        alignSelf: "center",
        position: "absolute",
        bottom: bottom + 84,
        maxWidth: "94%",
        borderWidth: 1,
        borderColor: line,
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 18,
        backgroundColor: aisle,
      }}
    >
      <T weight="bold" style={{ flexShrink: 1 }}>
        {message.text}
      </T>
      {message.undo && (
        <Button
          small
          primary
          text="Undo"
          on={() => {
            message.undo?.();
            announce(undefined);
          }}
        />
      )}
    </View>
  );
  return { show, queue, save, trailer, record, note, toast };
}
export type Actions = ReturnType<typeof useActions>;
