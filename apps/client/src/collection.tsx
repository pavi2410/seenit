import { ArtworkLink } from "./artwork-motion";
import { useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import type { Actions } from "./actions";
import { Poster } from "./posters";
import { View, Pressable } from "react-native";
import { Check, ChevronRight } from "lucide-react-native";
import { type Title, type Profile, complete, localDay, related } from "@seenit/core";
import { api, catalog, dateLabel, url } from "./data";
import { Art, row, T, Rail } from "./ui";
import { screen, dim } from "./tokens";

const collections = [
  {
    name: "Harry Potter",
    ids: [671, 672, 673, 674, 675, 767, 12444, 12445].map((n) => "movie-" + n),
  },
  { name: "Dune", ids: ["movie-438631", "movie-693134", "movie-1170608"] },
  { name: "Westeros", ids: ["tv-1399", "tv-94997", "tv-224372"] },
];
export function Collection({
  title,
  p,
  accent,
  show,
}: {
  title: Title;
  p: Profile;
  accent: string;
  show: (t: Title) => void;
}) {
  const remote = useQuery({
    queryKey: ["collection", title.collectionId],
    enabled: !!url && !!title.collectionId,
    queryFn: () => api<{ name: string; titles: Title[] }>("/collection/" + title.collectionId),
  });
  const group = collections.find((g) => g.ids.includes(title.id));
  const memberTitles =
    remote.data?.titles ??
    group?.ids
      .map((id) => (id === title.id ? title : catalog.find((t) => t.id === id)))
      .filter((t): t is Title => !!t);
  if (!memberTitles?.length) return null;
  const count = memberTitles.filter((t) => complete(t, p)).length;
  return (
    <View style={{ gap: 12 }}>
      <View style={{ gap: 4, marginBottom: 4 }}>
        <T variant="heading" size={21}>
          {remote.data?.name ?? group?.name}
        </T>
        <T size={13} color={dim}>
          In release order, {count} of {memberTitles.length} watched
        </T>
      </View>
      {memberTitles.map((t, i) => (
        <ArtworkLink key={t.id} id={t.id} uri={t.poster} radius={5} onPress={() => show(t)}>
          {(node, press) => (
            <Pressable
              accessibilityRole="button"
              style={{ ...row, gap: 12 }}
              disabled={t.id === title.id}
              onPress={press}
            >
              <View
                ref={node}
                collapsable={false}
                style={{ width: 38, height: 54, borderRadius: 5, overflow: "hidden" }}
              >
                <Art uri={t.poster} />
              </View>
              <View style={{ flex: 1 }}>
                <T variant="title" color={t.id === title.id ? accent : screen}>
                  {i + 1}. {t.name}
                </T>
                <T color={dim} size={12}>
                  {t.date > localDay() ? dateLabel(t.date) : t.year}
                  {p.progress[t.id] && !complete(t, p) ? ", in progress" : ""}
                </T>
              </View>
              {complete(t, p) ? (
                <Check size={18} color={accent} />
              ) : t.id !== title.id ? (
                <ChevronRight color={dim} size={18} />
              ) : null}
            </Pressable>
          )}
        </ArtworkLink>
      ))}
    </View>
  );
}

export function Related({
  title,
  p,
  act,
  gutter,
}: {
  title: Title;
  p: Profile;
  act: Actions;
  gutter: number;
}) {
  const cache = useQueryClient();
  const recent = cache.getQueryData<InfiniteData<{ titles: Title[] }>>(["cinemeta", ""]);
  const remote = cache.getQueryData<{ titles: Title[] }>(["titles", p.country, ""]);
  const candidates = new Map(
    [...catalog, ...(remote?.titles ?? recent?.pages.flatMap((page) => page.titles) ?? [])].map(
      (t) => [t.id, t],
    ),
  );
  const matches = related(title, [...candidates.values()], p).filter(
    (r) => !p.queue.includes(r.t.id),
  );
  if (!matches.length || (p.only && p.services.length && remote)) return null;
  return (
    <Rail gutter={gutter} title="More like this" step={154}>
      {matches.map(({ t, reason }) => (
        <Poster quickAction={false} key={t.id} t={t} act={act} p={p} reason={reason} width={138} />
      ))}
    </Rail>
  );
}
