import { PosterGrid } from "./loading";
import { ArtworkLink } from "./artwork-motion";
import { View, Pressable, useWindowDimensions, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Check, Plus, Bookmark, Sparkles, CalendarDays, ChevronRight } from "lucide-react-native";
import { type Title, type Profile, rank, continuing, localDay } from "@seenit/core";
import { time, label, stamp } from "./data";
import { Art, T, lime, dim, row, Button, Rail } from "./ui";
import type { Actions } from "./actions";
export function Poster({
  t,
  width,
  act,
  p,
  reason,
  quickAction = true,
}: {
  t: Title;
  width: number;
  act: Actions;
  p: Profile;
  reason?: string;
  quickAction?: boolean;
}) {
  const saved = p.saved.includes(t.id);
  const queued = p.queue.includes(t.id);
  return (
    <View style={{ width, gap: 6 }}>
      <ArtworkLink id={t.id} uri={t.poster} radius={13} onPress={() => act.show(t)}>
        {(node, press) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.name}
            onPress={press}
            style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({
              opacity: hovered ? 0.82 : 1,
              gap: 9,
            })}
          >
            <View
              ref={node}
              collapsable={false}
              style={{
                aspectRatio: 2 / 3,
                borderRadius: 13,
                overflow: "hidden",
                backgroundColor: "#202129",
              }}
            >
              <Art uri={t.poster} />
            </View>
            <T variant="title" numberOfLines={1}>
              {t.name}
            </T>
          </Pressable>
        )}
      </ArtworkLink>
      {reason ? (
        <View style={{ ...row, gap: 5 }}>
          <Sparkles color={lime} size={12} />
          <T color="#c6c9cf" size={12} numberOfLines={width < 145 ? 3 : 2} style={{ flex: 1 }}>
            {reason.replace(/^More with /, "With ")}
          </T>
        </View>
      ) : (
        <T color={dim} size={12}>
          {t.year ? t.year + " · " : ""}
          {t.series ? "Series" : time(t.minutes)}
        </T>
      )}
      {quickAction && (
        <Button
          name={
            reason
              ? (queued ? "Remove from queue " : "Queue ") + t.name
              : (saved ? "Unsave " : "Save ") + t.name
          }
          icon={reason ? (queued ? Check : Plus) : saved ? Check : Bookmark}
          small
          active={reason ? queued : saved}
          on={() => (reason ? act.queue(t) : act.save(t))}
          style={{ position: "absolute", right: 8, top: 8, backgroundColor: "#08090bd9" }}
        />
      )}
    </View>
  );
}
export function Home({
  loading,
  items,
  allowed,
  p,
  act,
  width,
}: {
  loading: boolean;
  items: Title[];
  allowed: Title[];
  p: Profile;
  act: Actions;
  width: number;
}) {
  const { width: viewport } = useWindowDimensions();
  const small = viewport < 800;
  const gutter = (viewport - width) / 2;
  const ranked = rank(items, p).filter((x) => allowed.includes(x.t));
  const picks = ranked.filter((x) => !p.queue.includes(x.t.id));
  const plan = items
    .filter((t) => p.plans[t.id] > Date.now())
    .sort((a, b) => p.plans[a.id] - p.plans[b.id])[0];
  const watching = items
    .filter((t) => continuing(t, p))
    .sort((a, b) => p.progress[b.id].at - p.progress[a.id].at);
  const card = small ? Math.min(width * 0.87, 440) : (width + 16) / (width >= 1020 ? 3 : 2) - 16;
  const poster = small
    ? Math.min(169, width * 0.397)
    : (width + 16) / Math.max(4, Math.floor(width / 175)) - 16;
  const strip = (heading: string, ts: Title[]) =>
    ts.length > 0 && (
      <Rail gutter={gutter} title={heading} step={(poster + 16) * 2}>
        {ts.slice(0, 14).map((x) => (
          <Poster key={x.id} t={x} p={p} act={act} width={poster} />
        ))}
      </Rail>
    );
  const actor =
    p.actors[0] ||
    ranked
      .find(
        (x) =>
          x.reason.startsWith("More with ") &&
          ranked.filter((r) => r.reason === x.reason).length > 1,
      )
      ?.reason.slice(10);
  return (
    <>
      {watching.length > 0 && (
        <Rail gutter={gutter} title="Continue Watching" step={card + 16}>
          {watching.map((x) => {
            const index = p.progress[x.id].index;
            const ep = x.episodes[index];
            const season = ep ? x.episodes.filter((e) => e.s === ep.s) : [];
            const pct = ep ? (ep.e - 1) / season.length : 0;
            return (
              <ArtworkLink
                key={x.id}
                id={x.id}
                radius={20}
                uri={x.image || x.poster}
                onPress={() => act.show(x)}
              >
                {(node, press) => (
                  <View
                    ref={node}
                    collapsable={false}
                    style={{
                      width: card,
                      minHeight: Math.max(183, card * 0.59),
                      borderRadius: 20,
                      overflow: "hidden",
                      backgroundColor: "#22242d",
                      justifyContent: "flex-end",
                    }}
                  >
                    <Art uri={x.image || x.poster} />
                    <LinearGradient
                      pointerEvents="none"
                      colors={["#05050933", "transparent", "#050609b0", "#050609f7"]}
                      locations={[0, 0.22, 0.62, 1]}
                      style={StyleSheet.absoluteFill}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={"Continue " + x.name}
                      onPress={press}
                      style={{
                        flex: 1,
                        justifyContent: "flex-end",
                        paddingHorizontal: 17,
                        paddingTop: 50,
                        paddingBottom: 9,
                      }}
                    >
                      <T variant="title" size={23} numberOfLines={2} style={{ lineHeight: 28 }}>
                        {x.name}
                      </T>
                    </Pressable>
                    <View
                      style={{
                        ...row,
                        paddingHorizontal: 16,
                        paddingBottom: 16,
                        justifyContent: "space-between",
                      }}
                    >
                      <Pressable onPress={press} style={{ flex: 1, gap: 5 }}>
                        <T color="#e2e3e7" weight="bold" size={13}>
                          {x.series ? label(x, index) : "Movie in progress"}
                        </T>
                        {ep && (
                          <View
                            style={{
                              height: 4,
                              borderRadius: 3,
                              overflow: "hidden",
                              backgroundColor: "#ffffff4d",
                              maxWidth: 104,
                            }}
                          >
                            <View
                              style={{
                                height: 4,
                                width: `${Math.min(100, 100 * pct)}%`,
                                backgroundColor: lime,
                              }}
                            />
                          </View>
                        )}
                      </Pressable>
                      <Button
                        icon={Check}
                        text={ep && card >= 285 ? "Episode watched" : "Seen it"}
                        name={
                          ep
                            ? "Mark " + x.name + " " + label(x, index) + " watched"
                            : "Mark " + x.name + " watched"
                        }
                        primary
                        on={() => act.record(x, index + 1)}
                        style={{ borderRadius: 28, paddingHorizontal: 13, minHeight: 42 }}
                      />
                    </View>
                  </View>
                )}
              </ArtworkLink>
            );
          })}
        </Rail>
      )}
      {plan && (
        <Pressable
          accessibilityRole="button"
          onPress={() => act.show(plan, true)}
          style={{ ...row, backgroundColor: "#1b1c23", borderRadius: 15, padding: 15 }}
        >
          <CalendarDays color={lime} size={21} />
          <T variant="title" numberOfLines={1} style={{ flex: 1 }}>
            {plan.name}
          </T>
          <T color={dim} size={12}>
            {stamp(p.plans[plan.id])}
          </T>
          <ChevronRight size={16} color={dim} />
        </Pressable>
      )}
      {picks.length > 0 ? (
        <Rail gutter={gutter} title="Picked for you" step={(poster + 16) * 2}>
          {picks.slice(0, 12).map(({ t, reason }) => (
            <Poster key={t.id} t={t} p={p} act={act} width={poster} reason={reason} />
          ))}
        </Rail>
      ) : loading ? (
        <View style={{ gap: 12, overflow: "hidden" }}>
          <T variant="heading" size={21}>
            Picked for you
          </T>
          <PosterGrid
            width={poster}
            cols={Math.floor((width + 16) / (poster + 16))}
            label="Loading recommendations"
          />
        </View>
      ) : (
        <T color={dim}>No fresh picks yet. Discover more titles or adjust your preferences.</T>
      )}
      {strip("In your queue", p.queue.map((id) => items.find((t) => t.id === id)!).filter(Boolean))}
      {!!actor &&
        strip(
          "More with " + actor,
          ranked.map((x) => x.t).filter((t) => t.cast.includes(actor)),
        )}
      {strip(
        "Bollywood favourites",
        ranked.map((x) => x.t).filter((t) => t.lang === "Hindi"),
      )}
      {strip(
        "New releases",
        allowed
          .filter(
            (t) =>
              Date.parse(t.date) >= Date.now() - 365 * 86400000 && Date.parse(t.date) <= Date.now(),
          )
          .sort((a, b) => b.date.localeCompare(a.date)),
      )}
      {strip(
        "Coming soon",
        items.filter((t) => t.date > localDay()).sort((a, b) => a.date.localeCompare(b.date)),
      )}
    </>
  );
}
