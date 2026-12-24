import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import {
  Bell,
  BellRing,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Ellipsis,
  Trash2,
} from "lucide-react-native";
import { complete, continuing, localDay, type Profile, type Title } from "@seenit/core";
import { useActions } from "./actions";
import { ArtworkLink } from "./artwork-motion";
import { useTitles, type Release } from "./catalogue";
import { clock, dateLabel, episodeLabel, stamp, time, useLibrary } from "./data";
import { remind } from "./device";
import { ListRow, PosterGrid } from "./loading";
import { corner, Poster, TitleRow } from "./posters";
import { Shell, useFrame } from "./shell";
import { Choices, Item, Sheet } from "./title-controls";
import { alarm, bulb, dim, seat, soft } from "./tokens";
import { Art, Button, Section, T } from "./ui";

const shelves: Record<string, { holds: (t: Title, p: Profile) => boolean; empty: string }> = {
  Saved: {
    holds: (t, p) => p.saved.includes(t.id),
    empty: "Tap the bookmark on any poster to save it here.",
  },
  Watching: {
    holds: (t, p) => continuing(t, p),
    empty: "Titles you’ve started appear here.",
  },
  Finished: {
    holds: (t, p) => complete(t, p),
    empty: "Movies and series you finish appear here.",
  },
  Loved: {
    holds: (t, p) => p.liked.includes(t.id),
    empty: "Open a title, tap More, then Loved it.",
  },
  History: {
    holds: (t, p) => !!p.progress[t.id],
    empty: "Everything you’ve started or finished appears here.",
  },
  Following: {
    holds: (t, p) => p.following.includes(t.id),
    empty: "Follow a title to hear about new releases.",
  },
  Paused: {
    holds: (t, p) => p.paused.includes(t.id),
    empty: "Series you pause stay here until you resume them.",
  },
  Hidden: {
    holds: (t, p) => p.hidden.includes(t.id),
    empty: "Titles marked Not for me appear here.",
  },
};

export function Mine() {
  const { view = "plan" } = useLocalSearchParams<{ view?: string }>();
  const titles = useTitles();
  const act = useActions();
  const { gutter, wide } = useFrame();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => scroll.current?.scrollTo({ y: 0, animated: false }), [view]);
  return (
    <Shell tab="Mine" titles={titles} act={act} scroll={scroll}>
      <View style={{ paddingHorizontal: gutter, paddingTop: 12, gap: wide ? 36 : 28 }}>
        <View style={{ gap: 18, maxWidth: 420 }}>
          <T variant="title" size={wide ? 48 : 38} accessibilityRole="header">
            Mine
          </T>
          <Choices
            accent={bulb}
            track={seat}
            options={[
              { label: "Plan", value: "plan" },
              { label: "Library", value: "library" },
            ]}
            value={view === "library" ? "library" : "plan"}
            choose={(view) => router.setParams({ view })}
          />
        </View>
        {view === "library" ? (
          <Library titles={titles} act={act} />
        ) : (
          <Plan titles={titles} act={act} />
        )}
      </View>
    </Shell>
  );
}

type Props = { titles: ReturnType<typeof useTitles>; act: ReturnType<typeof useActions> };

function Library({ titles: { p, items, restoring }, act }: Props) {
  const { gutter, gap, cols, poster } = useFrame();
  const [shelf, choose] = useState("Saved");
  const [visible, more] = useState(30);
  const held = items.filter((t) => shelves[shelf].holds(t, p));
  return (
    <View style={{ gap: 24 }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -gutter }}
        contentContainerStyle={{ gap: 8, paddingHorizontal: gutter }}
      >
        {Object.entries(shelves).map(([name, { holds }]) => {
          const count = items.filter((t) => holds(t, p)).length;
          return (
            <Button
              key={name}
              small
              text={count ? name + " " + count : name}
              active={name === shelf}
              on={() => {
                choose(name);
                more(30);
              }}
            />
          );
        })}
      </ScrollView>
      {held.length ? (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "flex-start",
            columnGap: gap,
            rowGap: 26,
          }}
        >
          {held.slice(0, visible).map((t) => (
            <Poster key={t.id} t={t} width={poster} p={p} act={act} />
          ))}
        </View>
      ) : restoring ? (
        <PosterGrid label="Loading library" width={poster} cols={cols} gap={gap} rows={2} />
      ) : (
        <View style={{ gap: 16, alignItems: "flex-start" }}>
          <T size={16} color={soft}>
            {shelves[shelf].empty}
          </T>
          <Button text="Find a title" on={() => router.navigate("/find")} />
        </View>
      )}
      {held.length > visible && <Button text="Show more" on={() => more(visible + 30)} />}
    </View>
  );
}

function Plan({ titles, act }: Props) {
  const { p, items, planned, releases, tracked, restoring, loading } = titles;
  const { set } = useLibrary();
  const { wide } = useFrame();
  const [menu, open] = useState<string>();
  // Planning a title also queues it. Show it once, under its date.
  const undated = p.queue.filter((id) => !p.plans[id]);
  const mine = releases.filter((r) => tracked.includes(r.t.id));
  const others = releases.filter((r) => !tracked.includes(r.t.id));
  const selected = items.find((t) => t.id === menu);
  const place = menu ? undated.indexOf(menu) : -1;

  function swap(id: string, other: string) {
    const queue = p.queue.slice();
    const [a, b] = [queue.indexOf(id), queue.indexOf(other)];
    [queue[a], queue[b]] = [queue[b], queue[a]];
    set({ queue });
    open(undefined);
  }
  async function follow({ t, date, name }: Release) {
    const enabled = await remind(
      t.id + date,
      t.name + " · " + name,
      Date.parse(date + "T09:00:00"),
    ).catch(() => false);
    const now = useLibrary.getState().p.following;
    set({ following: [...new Set([...now, t.id])] }, t);
    act.note(
      enabled
        ? "Reminder set for 9 AM on release day"
        : "Following in SeenIt. Device alerts are off.",
    );
  }
  const release = (r: Release) => {
    const on = p.following.includes(r.t.id);
    return (
      <TitleRow
        key={r.t.id + r.date}
        t={r.t}
        detail={r.name + ", " + dateLabel(r.date)}
        on={() => act.show(r.t)}
      >
        <Button
          small
          icon={on ? BellRing : Bell}
          active={on}
          name={(on ? "Reset reminder for " : "Remind me about ") + r.t.name}
          on={() => void follow(r)}
        />
      </TitleRow>
    );
  };
  return (
    <View style={{ gap: wide ? 44 : 34 }}>
      <Week planned={planned} releases={mine} p={p} act={act} />
      <View style={{ flexDirection: wide ? "row" : "column", gap: wide ? 64 : 34 }}>
        <View style={{ gap: 34, ...(wide ? { flex: 1 } : {}) }}>
          {(planned.length > 0 || (restoring && Object.keys(p.plans).length > 0)) && (
            <Section title="Planned">
              {planned.length ? (
                planned.map((t) => (
                  <TitleRow
                    key={t.id}
                    t={t}
                    detail={(p.plans[t.id] < Date.now() ? "Missed, " : "") + stamp(p.plans[t.id])}
                    on={() => act.show(t)}
                  >
                    <Button
                      small
                      icon={CalendarDays}
                      name={"Change plan for " + t.name}
                      on={() => act.show(t, true)}
                    />
                  </TitleRow>
                ))
              ) : (
                <ListRow label="Loading plans" />
              )}
            </Section>
          )}
          <Section title="Queue">
            {undated.map((id) => {
              const t = items.find((x) => x.id === id);
              if (!t) return restoring ? <ListRow key={id} label="Loading queued title" /> : null;
              return (
                <TitleRow
                  key={id}
                  t={t}
                  detail={
                    t.series
                      ? episodeLabel(t, p.progress[id]?.index ?? 0)
                      : t.minutes
                        ? "Movie, " + time(t.minutes).trim()
                        : "Movie"
                  }
                  on={() => act.show(t)}
                >
                  <Button
                    small
                    icon={CalendarDays}
                    text={wide ? "Plan" : undefined}
                    name={"Plan " + t.name}
                    on={() => act.show(t, true)}
                  />
                  <Button
                    small
                    plain
                    icon={Ellipsis}
                    name={"More for " + t.name}
                    on={() => open(id)}
                  />
                </TitleRow>
              );
            })}
            {!undated.length && (
              <View style={{ gap: 14, alignItems: "flex-start" }}>
                <T size={16} color={soft}>
                  {planned.length
                    ? "Everything in your queue has a time."
                    : "Queue something to watch later, then give it a time."}
                </T>
                <Button text="Find a title" on={() => router.navigate("/find")} />
              </View>
            )}
          </Section>
        </View>
        <View style={wide ? { flex: 1 } : undefined}>
          <Section title="Coming soon">
            {releases.length ? (
              [...mine, ...others].map(release)
            ) : loading || restoring ? (
              <ListRow label="Loading upcoming releases" />
            ) : (
              <T size={16} color={soft}>
                No confirmed release dates yet.
              </T>
            )}
          </Section>
        </View>
      </View>
      {selected && (
        <Sheet title={selected.name} close={() => open(undefined)}>
          {place > 0 && (
            <Item
              icon={ChevronUp}
              title="Move up"
              on={() => swap(selected.id, undated[place - 1])}
            />
          )}
          {place >= 0 && place < undated.length - 1 && (
            <Item
              icon={ChevronDown}
              title="Move down"
              on={() => swap(selected.id, undated[place + 1])}
            />
          )}
          <Item
            icon={Trash2}
            title="Remove from queue"
            accent={alarm}
            on={() => {
              open(undefined);
              act.queue(selected);
            }}
          />
        </Sheet>
      )}
    </View>
  );
}

// The next seven days, with a poster on each day that has a plan or a tracked release.
function Week({
  planned,
  releases,
  p,
  act,
}: {
  planned: Title[];
  releases: Release[];
  p: Profile;
  act: Props["act"];
}) {
  const { wide } = useFrame();
  const start = new Date();
  start.setHours(12, 0, 0, 0);
  return (
    <View style={{ flexDirection: "row", gap: wide ? 14 : 6, maxWidth: 860 }}>
      {Array.from({ length: 7 }, (_, i) => {
        const date = new Date(start);
        date.setDate(date.getDate() + i);
        const day = localDay(+date);
        const entries = [
          ...planned
            .filter((t) => localDay(p.plans[t.id]) === day)
            .map((t) => ({ t, note: clock(p.plans[t.id]) })),
          ...releases.filter((r) => r.date === day).map((r) => ({ t: r.t, note: r.name })),
        ];
        const entry = entries[0];
        const color = i === 0 ? bulb : dim;
        const slot = { aspectRatio: 2 / 3, borderRadius: corner, overflow: "hidden" } as const;
        return (
          <View key={day} style={{ flex: 1, gap: 8 }}>
            <View style={{ alignItems: "center" }}>
              <T size={12} color={color}>
                {date.toLocaleDateString("en-US", { weekday: "short" })}
              </T>
              <T variant="title" weight="bold" size={17} color={i === 0 ? bulb : soft}>
                {date.getDate()}
              </T>
            </View>
            {entry ? (
              <ArtworkLink
                id={entry.t.id}
                uri={entry.t.poster}
                radius={corner}
                onPress={() => act.show(entry.t)}
              >
                {(node, press) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={dateLabel(day) + ", " + entry.t.name + ", " + entry.note}
                    onPress={press}
                  >
                    <View ref={node} collapsable={false} style={{ ...slot, backgroundColor: seat }}>
                      <Art uri={entry.t.poster} />
                    </View>
                    {entries.length > 1 && (
                      <T size={12} color={dim} style={{ textAlign: "center", marginTop: 4 }}>
                        +{entries.length - 1}
                      </T>
                    )}
                  </Pressable>
                )}
              </ArtworkLink>
            ) : (
              <View style={{ ...slot, backgroundColor: seat }} />
            )}
          </View>
        );
      })}
    </View>
  );
}
