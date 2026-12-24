import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Check, ListPlus, Play, Shuffle } from "lucide-react-native";
import { complete, localDay, next, rank, type Title } from "@seenit/core";
import { useActions } from "./actions";
import { ArtworkLink } from "./artwork-motion";
import { useTitles } from "./catalogue";
import { clock, episodeLabel, label, seasonProgress, time } from "./data";
import { Block, Loading, PosterGrid } from "./loading";
import { corner, Poster } from "./posters";
import { Shell, useFrame } from "./shell";
import { spill, useAccent } from "./theme";
import { aisle, bulb, dim, room, scrim, screen, soft } from "./tokens";
import { Art, Button, Progress, Rail, T, row, wrap } from "./ui";

type Choice = { t: Title; why: string; fresh?: boolean };

export function Tonight() {
  const titles = useTitles();
  const act = useActions();
  const frame = useFrame();
  const { p, today, items, allowed, planned, watching } = titles;
  const { wide, height, gutter, content, gap } = frame;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [chosen, choose] = useState<string>();
  const loading = titles.loading || titles.restoring;

  const picks = rank(items, p).filter(({ t }) => allowed.includes(t) && !p.queue.includes(t.id));
  const candidates: Choice[] = [
    ...planned
      .filter((t) => localDay(p.plans[t.id]) === today)
      .map((t) => ({ t, why: "Planned for " + clock(p.plans[t.id]) })),
    ...watching.map((t) => ({
      t,
      why: t.series ? episodeLabel(t, p.progress[t.id].index) : "You’ve started this",
    })),
    ...p.queue
      .map((id) => items.find((t) => t.id === id))
      .filter((t): t is Title => !!t?.date && t.date <= today && !complete(t, p))
      .map((t) => ({ t, why: "From your queue" })),
    ...picks.slice(0, 8).map(({ t, reason }) => ({ t, why: reason, fresh: true })),
  ];
  // A planned title is usually queued too. Its first, most specific entry wins.
  const choices = candidates.filter(
    (c, i) => candidates.findIndex((other) => other.t.id === c.t.id) === i,
  );
  const index = Math.max(
    0,
    choices.findIndex((c) => c.t.id === chosen),
  );
  const choice = choices[index] as Choice | undefined;
  const art = choice ? choice.t.image || choice.t.poster : "";
  const accent = useAccent(p.immersive, art, bulb);
  const upcoming = choices[(index + 1) % choices.length]?.t;
  const preload = upcoming?.image || upcoming?.poster;
  useEffect(() => {
    if (preload) void Image.prefetch(preload).catch(() => false);
  }, [preload]);
  const lit = choice ? spill(accent, 0.2) : room;

  const heroHeight = Math.round(
    wide ? Math.max(480, Math.min(780, height * 0.78)) : Math.max(440, Math.min(660, height * 0.7)),
  );
  const others = watching.filter((t) => t.id !== choice?.t.id);
  const something = picks.filter(({ t }) => t.id !== choice?.t.id);
  const tile = wide
    ? (content + gap) / (content >= 1000 ? 4 : 3) - gap
    : Math.min(280, content * 0.68);
  const poster = wide ? frame.poster : Math.min(150, content * 0.38);

  return (
    <Shell tab="Tonight" titles={titles} act={act} scroll={scroll} overArtwork={!!choice}>
      {choice ? (
        <Hero
          choice={choice}
          art={art}
          accent={accent}
          lit={lit}
          height={heroHeight}
          act={act}
          p={p}
          today={today}
          frame={frame}
          another={
            choices.length > 1
              ? () => choose(choices[(index + 1) % choices.length].t.id)
              : undefined
          }
        />
      ) : loading ? (
        <Loading
          label="Finding something to watch"
          style={{
            height: heroHeight - 60,
            justifyContent: "flex-end",
            paddingHorizontal: gutter,
            gap: 16,
          }}
        >
          <Block width="70%" height={40} radius={8} />
          <Block width="42%" height={16} />
          <Block height={52} radius={26} />
        </Loading>
      ) : (
        <View style={{ paddingHorizontal: gutter, paddingTop: 72, gap: 14, maxWidth: 620 }}>
          <T variant="title" size={34} accessibilityRole="header">
            Nothing lined up yet
          </T>
          <T color={soft} size={16}>
            Search for something you’re watching, or loosen your subscription and language
            preferences.
          </T>
          <View style={{ ...wrap, marginTop: 8 }}>
            <Button primary text="Find something" on={() => router.navigate("/find")} />
            <Button text="Preferences" on={() => router.push("/preferences")} />
          </View>
        </View>
      )}
      <View>
        <LinearGradient
          pointerEvents="none"
          colors={[lit, room]}
          style={{ position: "absolute", top: -1, left: 0, right: 0, height: 461 }}
        />
        <View
          style={{ paddingHorizontal: gutter, paddingTop: wide ? 44 : 34, gap: wide ? 48 : 36 }}
        >
          {others.length > 0 && (
            <Rail title="Also in progress" gutter={gutter} gap={gap} step={(tile + gap) * 2}>
              {others.map((t) => (
                <InProgress
                  key={t.id}
                  t={t}
                  width={tile}
                  index={p.progress[t.id].index}
                  act={act}
                />
              ))}
            </Rail>
          )}
          {something.length > 0 ? (
            <Rail title="Something new" gutter={gutter} gap={gap} step={(poster + gap) * 3}>
              {something.slice(0, 14).map(({ t, reason }) => (
                <Poster key={t.id} t={t} p={p} act={act} width={poster} reason={reason} />
              ))}
            </Rail>
          ) : (
            loading && (
              <View style={{ gap: 16, overflow: "hidden" }}>
                <T variant="heading" size={20}>
                  Something new
                </T>
                <PosterGrid
                  width={poster}
                  gap={gap}
                  cols={Math.floor((content + gap) / (poster + gap))}
                  label="Loading recommendations"
                />
              </View>
            )
          )}
        </View>
      </View>
    </Shell>
  );
}

function Hero({
  choice: { t, why, fresh },
  art,
  accent,
  lit,
  height,
  act,
  p,
  today,
  frame,
  another,
}: {
  choice: Choice;
  art: string;
  accent: string;
  lit: string;
  height: number;
  act: ReturnType<typeof useActions>;
  p: ReturnType<typeof useTitles>["p"];
  today: string;
  frame: ReturnType<typeof useFrame>;
  another?: () => void;
}) {
  const { wide, gutter, content } = frame;
  const at = p.progress[t.id]?.index ?? 0;
  const started = !!p.progress[t.id];
  const ep = next(t, p);
  // Search previews can arrive without episodes. Tracking them needs the full title page.
  const ready = t.series ? !!ep?.date && ep.date <= today : !!t.date && t.date <= today;
  const season = started ? seasonProgress(t, at) : undefined;
  const facts = [
    t.genres.slice(0, 2).join(" and ").toLowerCase(),
    t.series ? "series" : "movie",
    !t.series && t.minutes ? time(t.minutes).trim() : "",
  ].filter(Boolean);
  const summary = facts.slice(0, 2).join(" ") + (facts[2] ? ", " + facts[2] : "");
  return (
    <ArtworkLink id={t.id} uri={art} radius={0} onPress={() => act.show(t)}>
      {(node, press) => (
        <View ref={node} collapsable={false} style={{ height, justifyContent: "flex-end" }}>
          <View style={[StyleSheet.absoluteFill, { overflow: "hidden", backgroundColor: lit }]}>
            {/* Phones crop wide artwork heavily, so stop it short and show more of its width. */}
            <View style={{ height: wide ? height : Math.round(height * 0.8) }}>
              {/* A new key stops the last title’s artwork lingering under the next name. */}
              <Art key={art} uri={art} fallback={t.poster} banner={wide} />
              <LinearGradient
                pointerEvents="none"
                colors={[room + "c0", room + "00", lit + "00", lit + (wide ? "d8" : "b0"), lit]}
                locations={[0, 0.26, 0.42, wide ? 0.76 : 0.82, 1]}
                style={[StyleSheet.absoluteFill, { bottom: -1 }]}
              />
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={"Open " + t.name}
            onPress={press}
            style={StyleSheet.absoluteFill}
          />
          <View
            pointerEvents="box-none"
            style={{ width: Math.min(content, 680), marginLeft: gutter, gap: 14 }}
          >
            <View pointerEvents="none" style={{ gap: 6 }}>
              <T
                variant="title"
                accessibilityRole="header"
                size={wide ? 72 : t.name.length > 18 ? 38 : 48}
                numberOfLines={3}
              >
                {t.name}
              </T>
              <T size={wide ? 20 : 18} weight="bold" color={accent}>
                {why}
              </T>
              {!started && (
                <T size={15} color={soft}>
                  {summary.charAt(0).toUpperCase() + summary.slice(1)}
                </T>
              )}
            </View>
            {season && (
              <View style={{ maxWidth: 420 }}>
                <Progress
                  {...season}
                  color={accent}
                  label={season.seen + " of " + season.total + " episodes watched this season"}
                />
              </View>
            )}
            <View style={{ ...row, gap: 8, marginTop: 4 }}>
              <Button
                primary
                icon={ready && started ? Check : Play}
                text={!ready ? "Open title" : started ? "Watched it" : "Start watching"}
                name={
                  !ready
                    ? "Open " + t.name
                    : started
                      ? "Mark " + t.name + " " + label(t, at) + " watched"
                      : "Start watching " + t.name
                }
                on={() => {
                  if (!ready) return press();
                  act.record(t, started ? at + 1 : 0);
                }}
                style={{
                  backgroundColor: accent,
                  minHeight: 52,
                  borderRadius: 26,
                  ...(wide ? { minWidth: 190 } : { flex: 1 }),
                }}
              />
              {another && (
                <Button
                  icon={Shuffle}
                  name="Something else"
                  text={content >= 340 ? "Something else" : undefined}
                  on={another}
                  style={{
                    minWidth: 52,
                    minHeight: 52,
                    borderRadius: 26,
                    backgroundColor: screen + "24",
                  }}
                />
              )}
              {fresh && wide && (
                <Button
                  icon={ListPlus}
                  name={"Queue " + t.name}
                  on={() => act.queue(t)}
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 26,
                    backgroundColor: screen + "24",
                  }}
                />
              )}
            </View>
          </View>
        </View>
      )}
    </ArtworkLink>
  );
}

function InProgress({
  t,
  index,
  width,
  act,
}: {
  t: Title;
  index: number;
  width: number;
  act: ReturnType<typeof useActions>;
}) {
  const art = t.image || t.poster;
  const season = seasonProgress(t, index);
  return (
    <View style={{ width, gap: 10 }}>
      <ArtworkLink id={t.id} uri={art} radius={corner} onPress={() => act.show(t)}>
        {(node, press) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={"Continue " + t.name}
            onPress={press}
            style={({ pressed }) => ({ gap: 10, opacity: pressed ? 0.7 : 1 })}
          >
            <View
              ref={node}
              collapsable={false}
              style={{
                aspectRatio: 16 / 9,
                borderRadius: corner,
                overflow: "hidden",
                backgroundColor: aisle,
              }}
            >
              <Art uri={art} fallback={t.poster} />
            </View>
            <View style={{ gap: 2 }}>
              <T variant="title" weight="bold" size={16} numberOfLines={1}>
                {t.name}
              </T>
              <T size={14} color={dim}>
                {t.series ? episodeLabel(t, index) : "Movie, started"}
              </T>
            </View>
          </Pressable>
        )}
      </ArtworkLink>
      {season && (
        <Progress {...season} label={season.seen + " of " + season.total + " episodes watched"} />
      )}
      <Button
        small
        icon={Check}
        name={"Mark " + t.name + " " + label(t, index) + " watched"}
        on={() => act.record(t, index + 1)}
        style={{ position: "absolute", top: 6, right: 6, backgroundColor: scrim }}
      />
    </View>
  );
}
