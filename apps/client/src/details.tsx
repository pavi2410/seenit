import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAccent } from "./theme";
import { bannerHeight, LoadingCast, LoadingEpisodes } from "./title-loading";
import { Block, Loading, Paragraph } from "./loading";
import { Cast } from "./cast";
import { Collection, Related } from "./collection";
import {
  Pressable,
  View,
  Platform,
  useWindowDimensions,
  type LayoutChangeEvent,
} from "react-native";
import { useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  Check,
  Play,
  Heart,
  Bell,
  CalendarDays,
  CheckCheck,
  Eye,
  ArrowLeft,
  Ellipsis,
  ListPlus,
  CircleCheck,
  Pause,
  RotateCcw,
  Trash2,
  ThumbsDown,
  ExternalLink,
} from "lucide-react-native";
import { complete, localDay, type Offer, type Title } from "@seenit/core";
import { useLibrary, api, countries, time, label, stamp, toggle, dateLabel } from "./data";
import { T, Button, Art, wrap, row, open, dim, lime } from "./ui";
import { remind, cancel } from "./device";
import type { Actions } from "./actions";
import { Sheet, Shortcut, Item, line } from "./title-controls";
import { Plan } from "./watch-plan";
import { Episodes } from "./episodes";
type Panel = "schedule" | "more" | "story" | "clear" | "remove";
const lore: Record<string, string[][]> = {
  "tv-1399": [
    [
      "Trivia",
      "Why does the map move?",
      "The opening sequence uses moving gears and buildings to guide viewers through the geography of Westeros. Compare the stops across episodes.",
      "https://www.artofthetitle.com/title/game-of-thrones/",
    ],
    [
      "Fan theory",
      "Who built the map?",
      "One possible reading is that we are watching a model built by a maester. The clockwork supports that interpretation, but the opening does not identify its maker.",
    ],
    [
      "Lore",
      "Why does a house have a sigil?",
      "Look for the direwolf and lion. They let you identify the Starks and Lannisters on shields and banners, even in a crowd.",
    ],
    [
      "What if…",
      "What if Ned stayed in Winterfell?",
      "Imagine which alliances might form if the Starks stayed in the North. Where would that leave the king?",
    ],
  ],
  "movie-671": [
    [
      "Trivia",
      "How did the candles float?",
      "The crew first suspended candle-shaped tubes on wires. The finished Great Hall used digital candles.",
      "https://www.wbstudiotour.co.uk/the-experience/explore-the-tour/sets/the-great-hall/",
    ],
    [
      "Lore",
      "Why does the Sorting Hat matter?",
      "It decides which of four Hogwarts houses a new student joins. Watch how belonging shapes the friendships that follow.",
    ],
    [
      "What if…",
      "What if Harry joined Slytherin?",
      "Imagine his first year with a different set of friends. Who might become an unlikely ally?",
    ],
  ],
  "movie-693134": [
    [
      "Lore",
      "Why are stillsuits essential?",
      "On Arrakis, a stillsuit reclaims moisture from the body. Every drop is precious.",
    ],
    [
      "Watch for",
      "How does the landscape shape the story?",
      "Look for the scale of people against the desert, and listen for changes in the rhythm of footsteps.",
    ],
  ],
};
export function Details({
  initial,
  connected,
  planImmediately,
  onArtworkLayout,
  act,
  offer,
  close,
  gutter,
  loading,
}: {
  initial: Title;
  connected: boolean;
  planImmediately: boolean;
  onArtworkLayout: (e: LayoutChangeEvent) => void;
  act: Actions;
  offer?: Offer;
  close: () => void;
  gutter: number;
  loading: boolean;
}) {
  const { p, set } = useLibrary();
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const id = initial.id;
  const rec = p.progress[id];
  const [selected, pick] = useState<number>();
  const season =
    selected ?? initial.episodes[rec?.index ?? 0]?.s ?? initial.episodes.at(-1)?.s ?? 1;
  const [panel, show] = useState<Panel | null>(planImmediately ? "schedule" : null);
  const dismiss = () => show(null);
  const details = useQuery({
    queryKey: ["detail", id, season, p.country],
    enabled: connected && initial.series,
    queryFn: () =>
      api<{ title: Title; offer: Offer }>(
        "/title/" + id + "?country=" + p.country + "&season=" + season,
      ),
  });
  const t = details.data?.title || initial;
  const update = (patch: Partial<typeof p>) => set(patch, t);

  const done = complete(t, p);
  const [story, reveal] = useState<string[]>([]);
  const available = connected && t.series ? details.data?.offer : (details.data?.offer ?? offer);
  const upcoming =
    t.date > localDay() ? t.date : t.episodes.find((ep) => ep.date > localDay())?.date;

  const world = t.name.startsWith("Harry Potter")
    ? "movie-671"
    : ["tv-1399", "tv-224372", "tv-94997"].includes(id)
      ? "tv-1399"
      : t.name.startsWith("Dune")
        ? "movie-693134"
        : id;
  const fallback = p.immersive
    ? world === "tv-1399"
      ? "#94cbea"
      : world === "movie-671"
        ? "#dba458"
        : t.genres.includes("Sci-Fi")
          ? "#efaa70"
          : t.series
            ? "#aca2f3"
            : "#dd8a99"
    : lime;
  const accent = useAccent(p.immersive, t.image || t.poster, fallback);
  function record(index: number) {
    dismiss();
    act.record(t, index);
    pick(undefined);
  }
  const current = rec?.index || 0;
  const next = t.episodes[current];
  const canWatch = t.series
    ? !!next?.date && next.date <= localDay()
    : t.date
      ? t.date <= localDay()
      : !!t.year && t.year < new Date().getFullYear();
  const saved = p.saved.includes(id),
    queued = p.queue.includes(id),
    liked = p.liked.includes(id),
    following = p.following.includes(id);
  const paused = p.paused.includes(id);
  const hidden = p.hidden.includes(id);
  const hasEpisodes = t.series && !!t.episodes.length;
  const firstUnavailable = t.episodes.findIndex(
    (ep, i) => i >= current && (!ep.date || ep.date > localDay()),
  );
  const aired = firstUnavailable < 0 ? t.episodes.length : firstUnavailable;
  const wide = width >= 840;
  const sectionGap = wide ? 32 : 24;
  const premiere = !!upcoming && upcoming === t.date;
  const pending = (loading || details.isLoading) && !details.data;
  const waitingForStatus =
    pending && !done && !canWatch && (!upcoming || (t.series && !hasEpisodes));
  const showEpisodes = hasEpisodes || (pending && t.series);
  const cast = t.cast.length ? (
    <Cast title={t} favourites={p.actors} accent={accent} />
  ) : pending ? (
    <LoadingCast />
  ) : null;
  const split = wide && (showEpisodes || !!cast);
  const finish = (message: string) => {
    dismiss();
    act.note(message);
  };
  function toggleQueue() {
    if (queued && p.plans[id]) return show("remove");
    act.queue(t);
  }
  function follow() {
    if (following && upcoming) void cancel(id + upcoming);
    update({ following: toggle(p.following, id) });
    finish(following ? "Unfollowed releases" : "Following new releases");
  }
  async function onRelease() {
    if (!upcoming) return;
    update({ following: Array.from(new Set([...p.following, id])) });
    const ok = await remind(
      id + upcoming,
      t.name + " · release day",
      Date.parse(upcoming + "T09:00:00"),
    ).catch(() => false);
    finish(
      ok
        ? Platform.OS === "web"
          ? "9 AM reminder set while this tab stays open."
          : "9 AM local reminder set."
        : "Added to reminders. Device notifications unavailable.",
    );
  }
  const panelTitle = {
    schedule: p.plans[id] ? "Edit watch plan" : "Plan a watch",
    more: "More options",
    story: story[0],
    clear: "Clear progress?",
    remove: "Remove from queue?",
  };
  const justWatch =
    "https://www.justwatch.com/" +
    (p.country === "GB" ? "uk" : p.country.toLowerCase()) +
    "/search?q=" +
    encodeURIComponent(t.name);
  const hasListing =
    available && !!(available.included.length || available.rent.length || available.buy.length);
  const headerButton = { backgroundColor: "#090a0fbc", borderRadius: 24 };
  const meta = [
    t.lang || t.origin,
    t.series
      ? t.episodes.length &&
        (t.episodes.at(-1)?.s === 1 ? "1 season" : t.episodes.at(-1)?.s + " seasons")
      : t.minutes && time(t.minutes),
    t.genres.slice(0, 2).join(" / "),
  ]
    .filter(Boolean)
    .join("   ·   ");
  return (
    <>
      <View style={{ marginHorizontal: -gutter }}>
        <View
          onLayout={onArtworkLayout}
          style={{
            minHeight: bannerHeight(width, height) + top,
            justifyContent: "flex-end",
            backgroundColor: accent + "15",
            overflow: "hidden",
          }}
        >
          <Art uri={t.image || t.poster} banner />
          <LinearGradient
            pointerEvents="none"
            colors={["#05060863", "transparent", "#08090f63", "#0c0d11e6", "#0c0d11"]}
            locations={[0, 0.27, 0.52, 0.84, 1]}
            style={{ position: "absolute", inset: 0 }}
          />
          {p.immersive && (
            <LinearGradient
              pointerEvents="none"
              colors={["transparent", accent + "2a", accent + "15"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={{ position: "absolute", inset: 0 }}
            />
          )}
          <View
            style={{
              ...row,
              justifyContent: "space-between",
              position: "absolute",
              top: top + 14,
              left: gutter,
              right: gutter,
              zIndex: 2,
            }}
          >
            <Button name="Back" icon={ArrowLeft} on={close} style={headerButton} />
            <Button icon={Play} text="Trailer" on={() => act.trailer(t)} style={headerButton} />
          </View>
          <View style={{ paddingHorizontal: gutter, paddingTop: top + 132, gap: wide ? 6 : 4 }}>
            <T
              color={accent}
              weight="heavy"
              size={12}
              style={{ letterSpacing: 1.25, textShadowColor: "#000", textShadowRadius: 6 }}
            >
              {t.series ? "SERIES" : "MOVIE"}
              {premiere
                ? "   /   PREMIERES " + dateLabel(upcoming).toUpperCase()
                : t.year
                  ? "   /   " + t.year
                  : ""}
              {t.rating ? "    ★ " + t.rating : ""}
            </T>
            <T
              variant="title"
              accessibilityRole="header"
              size={wide ? 46 : 32}
              style={{
                lineHeight: wide ? 52 : 38,
                textShadowColor: "black",
                textShadowRadius: 12,
              }}
            >
              {t.name}
            </T>
            {!meta && pending && (
              <Loading label="Loading title information" style={{ paddingVertical: 4 }}>
                <Block width="50%" />
              </Loading>
            )}
            {!!meta && (
              <T color="#dedee6" size={14}>
                {meta}
              </T>
            )}
          </View>
        </View>
        <View
          style={{
            marginHorizontal: gutter,
            paddingTop: wide ? 24 : 20,
            borderBottomWidth: 1,
            borderColor: line,
            paddingBottom: wide ? 24 : 12,
          }}
        >
          {p.immersive && (
            <LinearGradient
              pointerEvents="none"
              colors={[accent + "15", "transparent"]}
              style={{ position: "absolute", left: -gutter, right: -gutter, height: 160, top: 0 }}
            />
          )}
          <View
            style={{
              flexDirection: wide ? "row" : "column",
              alignItems: wide ? "flex-start" : "stretch",
              gap: wide ? 32 : 8,
            }}
          >
            <View style={{ width: wide ? "44%" : "100%", gap: 8 }}>
              {waitingForStatus ? (
                <Loading label="Loading watch status">
                  <Block height={52} radius={15} />
                </Loading>
              ) : done || (rec && !canWatch && next) ? (
                <View style={{ ...row, minHeight: 52, justifyContent: "center" }}>
                  <CircleCheck size={21} color={accent} />
                  <T color={accent} weight="bold" size={16}>
                    {t.series ? "Caught up" : "Watched"}
                  </T>
                </View>
              ) : canWatch ? (
                <Button
                  primary
                  icon={Check}
                  style={{ backgroundColor: accent, minHeight: 52, borderRadius: 15 }}
                  text={t.series ? "Mark " + label(t, current) + " watched" : "Mark as watched"}
                  on={() => record(current + 1)}
                />
              ) : upcoming ? (
                <Button
                  primary
                  icon={Bell}
                  style={{ backgroundColor: accent, minHeight: 52 }}
                  text="Remind me on release day"
                  on={onRelease}
                />
              ) : (
                <T color={dim}>
                  {t.series ? "Episode dates unavailable" : "Release date unavailable"}
                </T>
              )}
              {!!upcoming && !premiere && (
                <T color={accent} style={{ textAlign: "center" }} size={13}>
                  Next release · {dateLabel(upcoming)}
                </T>
              )}
              {!!p.plans[id] && (
                <T color={accent} style={{ textAlign: "center" }} size={13}>
                  Planned for {stamp(p.plans[id])}
                </T>
              )}
            </View>
            <View style={{ ...row, gap: 4, ...(wide ? { flex: 1 } : {}) }}>
              {!rec && canWatch && (
                <Shortcut icon={Eye} text="Watching" on={() => record(0)} opensPanel={false} />
              )}
              <Shortcut
                icon={queued ? Check : ListPlus}
                text={queued ? "In queue" : "Queue"}
                active={queued ? accent : undefined}
                opensPanel={!!p.plans[id]}
                on={toggleQueue}
              />
              <Shortcut
                icon={CalendarDays}
                text={p.plans[id] ? "Edit plan" : "Schedule"}
                active={p.plans[id] ? accent : undefined}
                on={() => show("schedule")}
              />
              <Shortcut icon={Ellipsis} text="More" on={() => show("more")} />
            </View>
          </View>
        </View>
      </View>
      <View style={{ flexDirection: split ? "row" : "column", gap: split ? 48 : sectionGap }}>
        {showEpisodes && (
          <View style={wide ? { flex: 1.35 } : undefined}>
            {hasEpisodes ? (
              <Episodes
                loading={details.isLoading}
                key={season}
                t={t}
                current={current}
                season={season}
                pick={pick}
                record={record}
                accent={accent}
              />
            ) : (
              <LoadingEpisodes header />
            )}
          </View>
        )}
        <View
          style={{
            gap: sectionGap,
            paddingTop: wide && showEpisodes ? 8 : 0,
            ...(split ? { flex: showEpisodes ? 1 : 1.35 } : {}),
          }}
        >
          {(!!t.overview || !!t.director || pending) && (
            <View style={{ gap: 8 }}>
              {(showEpisodes || wide) && (
                <T variant="heading" size={21}>
                  {t.series ? "About the series" : "About the movie"}
                </T>
              )}
              {!t.overview && pending && <Paragraph label="Loading synopsis" />}
              {!!t.overview && (
                <T color="#dedee6" size={15} style={{ lineHeight: 23, maxWidth: 740 }}>
                  {t.overview}
                </T>
              )}
              {!!t.director && (
                <T color={dim} size={13}>
                  Directed by{" "}
                  <T size={13} weight="bold" color="#dedee6">
                    {t.director}
                  </T>
                </T>
              )}
            </View>
          )}
          <View style={{ gap: 8 }}>
            <View style={{ ...wrap, justifyContent: "space-between", gap: 8 }}>
              <T variant="heading" size={21}>
                Where to watch
              </T>
              <Pressable
                accessibilityRole="link"
                hitSlop={{ top: 8, bottom: 8 }}
                accessibilityLabel={"Check streaming options in " + countries[p.country]}
                onPress={() => open(available?.url || justWatch)}
                style={({ pressed }) => ({
                  ...row,
                  gap: 6,
                  minHeight: 28,
                  opacity: pressed ? 0.55 : 1,
                })}
              >
                <T color={accent} weight="bold">
                  {available?.url ? "TMDB" : "JustWatch"} · {countries[p.country]}
                </T>
                <ExternalLink size={15} color={accent} />
              </Pressable>
            </View>
            {hasListing &&
              (["included", "rent", "buy"] as const).map((k) =>
                available[k].length ? (
                  <View key={k} style={wrap}>
                    <T color={dim}>
                      {k === "included" ? "Included" : k === "rent" ? "Rent" : "Buy"}
                    </T>
                    {available[k].map((v) => (
                      <T weight="bold" key={v} color={p.services.includes(v) ? accent : "#fff"}>
                        {v}
                      </T>
                    ))}
                  </View>
                ) : null,
              )}
            {connected && !available && pending && (
              <Loading label="Checking availability">
                <Block width="63%" height={16} />
              </Loading>
            )}
            {details.isError && !details.data && (
              <Button text="Season unavailable · Retry" on={() => void details.refetch()} />
            )}
            {connected && available && (
              <T color={dim} size={12}>
                {hasListing ? "Availability via JustWatch" : "No confirmed listings"}
                {t.series ? " · Season " + season : ""}
              </T>
            )}
          </View>
          {showEpisodes && cast}
        </View>
        {!showEpisodes && !!cast && <View style={wide ? { flex: 1 } : undefined}>{cast}</View>}
      </View>
      <Collection title={t} p={p} accent={accent} show={act.show} />
      {lore[world] && (
        <View style={{ gap: 4 }}>
          <T variant="heading" size={21}>
            Explore the world
          </T>
          {lore[world].map((entry) => (
            <Item
              key={entry[1]}
              title={entry[1]}
              detail={entry[0]}
              arrow
              on={() => {
                reveal(entry);
                show("story");
              }}
            />
          ))}
        </View>
      )}
      <Related gutter={gutter} title={t} p={p} act={act} />
      {panel && (
        <Sheet title={panelTitle[panel]} subtitle={t.name} close={dismiss}>
          {panel === "schedule" && <Plan t={t} accent={accent} finish={finish} />}
          {panel === "story" && (
            <View style={{ gap: 14, paddingTop: 12 }}>
              <T variant="heading" size={19}>
                {story[1]}
              </T>
              <T size={16} style={{ lineHeight: 25 }}>
                {story[2]}
              </T>
              {!!story[3] && (
                <Item
                  external
                  title="Read the source"
                  accent={accent}
                  icon={ExternalLink}
                  on={() => open(story[3])}
                />
              )}
            </View>
          )}
          {panel === "more" && (
            <>
              {hasEpisodes && aired > current + 1 && (
                <Item
                  icon={CheckCheck}
                  title="Mark all aired episodes watched"
                  detail={aired + " episodes across all seasons"}
                  on={() => record(aired)}
                />
              )}
              <Item
                icon={Bookmark}
                checked={saved}
                title={saved ? "Remove from saved" : "Save to library"}
                on={() => {
                  dismiss();
                  act.save(t);
                }}
              />
              <Item
                icon={Heart}
                checked={liked}
                title={liked ? "Remove from loved" : "Loved it"}
                on={() => {
                  update({ liked: toggle(p.liked, id) });
                  finish(liked ? "Removed from loved" : "Added to loved");
                }}
              />
              <Item
                icon={Bell}
                title={following ? "Unfollow releases" : "Follow releases"}
                checked={following}
                on={follow}
              />
              {!!upcoming && canWatch && (
                <Item
                  icon={CalendarDays}
                  title="Remind me on release day"
                  detail={dateLabel(upcoming)}
                  on={onRelease}
                />
              )}
              {!!rec && !done && (
                <Item
                  icon={paused ? Play : Pause}
                  title={paused ? "Resume tracking" : "Pause tracking"}
                  on={() => {
                    update({ paused: toggle(p.paused, id) });
                    finish(paused ? "Tracking resumed" : "Tracking paused");
                  }}
                />
              )}
              {current > 0 && t.series && (
                <Item title="Undo last episode" icon={RotateCcw} on={() => record(current - 1)} />
              )}
              <Item
                icon={ThumbsDown}
                title={hidden ? "Restore recommendations" : "Not for me"}
                on={() => {
                  update({ hidden: toggle(p.hidden, id) });
                  finish(hidden ? "Restored recommendations" : "Hidden from recommendations");
                }}
              />
              {!!rec && (
                <Item
                  icon={Trash2}
                  title="Clear progress"
                  accent="#ffa6a6"
                  arrow
                  on={() => show("clear")}
                />
              )}
            </>
          )}
          {(panel === "clear" || panel === "remove") && (
            <View style={{ gap: 16, paddingTop: 12 }}>
              <T size={15}>
                {panel === "clear"
                  ? "This will clear your viewing history for this title."
                  : "This also cancels the watch plan for " + stamp(p.plans[id]) + "."}
              </T>
              <Button
                primary
                text={panel === "clear" ? "Clear progress" : "Remove and cancel plan"}
                style={{ backgroundColor: "#ffadad" }}
                on={() => {
                  if (panel === "remove") {
                    dismiss();
                    act.queue(t);
                    return;
                  }
                  const progress = { ...p.progress };
                  delete progress[id];
                  update({ progress, paused: p.paused.filter((x) => x !== id) });
                  pick(undefined);
                  finish("Progress cleared");
                }}
              />
              <Button plain text="Cancel" on={dismiss} />
            </View>
          )}
        </Sheet>
      )}
    </>
  );
}
