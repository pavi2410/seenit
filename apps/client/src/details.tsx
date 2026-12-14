import { useAccent } from "./theme";
import { Collection, Related } from "./collection";
import { View, Platform, useWindowDimensions } from "react-native";
import { useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery } from "@tanstack/react-query";
import {
  Bookmark,
  Check,
  Plus,
  Play,
  Heart,
  Bell,
  CalendarDays,
  ListVideo,
  Eye,
  ChevronDown,
  ChevronUp,
  ExternalLink,
} from "lucide-react-native";
import { complete, localDay, type Offer, type Title, type Profile } from "@seenit/core";
import { useLibrary, api, countries, time, label, stamp, toggle, dateLabel } from "./data";
import { T, Button, Input, Chips, Section, Art, wrap, open, dim, lime } from "./ui";
import { remind, cancel } from "./device";
import type { Actions } from "./actions";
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
function Plan({
  t,
  p,
  update,
}: {
  t: Title;
  p: Profile;
  update: (patch: Partial<Profile>) => void;
}) {
  const prev = p.plans[t.id];
  const base = new Date(prev || Date.now() + 3600000);
  const [day, setDay] = useState(localDay(+base));
  const [clock, setClock] = useState(prev ? base.toTimeString().slice(0, 5) : "20:00");
  const [feedback, tell] = useState("");
  const [custom, customize] = useState(false);
  async function schedule() {
    const at = Date.parse(day + "T" + clock + ":00");
    if (
      !/^\d\d:\d\d$/.test(clock) ||
      !Number.isFinite(at) ||
      localDay(at) !== day ||
      at <= Date.now()
    )
      return tell("Choose a future local date and time.");
    if (localDay(at) < t.date) return tell("This plan is before the release date.");
    if (Object.entries(p.plans).some(([id, when]) => id !== t.id && when === at))
      return tell("Another title is scheduled at this time. Pick another slot.");
    update({ plans: { ...p.plans, [t.id]: at }, queue: Array.from(new Set([...p.queue, t.id])) });
    const ok = await remind(t.id, "Time to watch " + t.name, at).catch(() => false);
    tell(
      ok
        ? Platform.OS === "web"
          ? "Saved. Keep this tab open for the reminder."
          : "Device reminder set."
        : "Saved in Calendar. Notifications are unavailable or disabled.",
    );
  }
  return (
    <Section title="Plan a watch">
      {prev && <T color={lime}>{stamp(prev)}</T>}
      <View style={wrap}>
        {["Today", "Tomorrow", "In 2 days"].map((d, i) => {
          const dt = new Date();
          dt.setDate(dt.getDate() + i);
          return (
            <Button
              key={d}
              small
              text={d}
              active={localDay(+dt) === day}
              on={() => setDay(localDay(+dt))}
            />
          );
        })}
      </View>
      <View style={wrap}>
        {["18:00", "20:00", "22:00"].map((value) => (
          <Button
            key={value}
            small
            active={clock === value}
            text={Number(value.slice(0, 2)) - 12 + " PM"}
            on={() => setClock(value)}
          />
        ))}
        <Button small active={custom} text="Custom" on={() => customize(!custom)} />
      </View>
      {Number.isFinite(Date.parse(day + "T" + clock + ":00")) && (
        <T color={dim}>{stamp(Date.parse(day + "T" + clock + ":00"))}</T>
      )}
      <View style={wrap}>
        {custom && (
          <>
            <Input
              value={day}
              onChangeText={setDay}
              accessibilityLabel="Date YYYY-MM-DD"
              placeholder="YYYY-MM-DD"
              style={{ width: 144 }}
            />
            <Input
              value={clock}
              onChangeText={setClock}
              accessibilityLabel="Time HH:mm"
              placeholder="HH:mm"
              style={{ width: 90 }}
            />
          </>
        )}
        <Button text={prev ? "Reschedule" : "Save plan"} icon={CalendarDays} on={schedule} />
        {!!prev && (
          <Button
            text="Remove plan"
            small
            on={() => {
              const plans = { ...p.plans };
              delete plans[t.id];
              update({ plans });
              void cancel(t.id);
              tell("Plan removed.");
            }}
          />
        )}
      </View>
      {!!feedback && <T color={dim}>{feedback}</T>}
    </Section>
  );
}
export function Details({
  initial,
  connected,
  planImmediately,
  act,
  actor,
  offer,
  close,
  gutter,
  loading,
}: {
  initial: Title;
  connected: boolean;
  planImmediately: boolean;
  act: Actions;
  actor: (v: string) => void;
  offer?: Offer;
  close: () => void;
  gutter: number;
  loading: boolean;
}) {
  const { p, set } = useLibrary();
  const { width } = useWindowDimensions();
  const id = initial.id;
  const rec = p.progress[id];
  const [selected, pick] = useState<number>();
  const season =
    selected ?? initial.episodes[rec?.index ?? 0]?.s ?? initial.episodes.at(-1)?.s ?? 1;
  const [expanded, expand] = useState(false);
  const details = useQuery({
    queryKey: ["detail", id, season, p.country],
    enabled: connected && initial.series,
    queryFn: () =>
      api<{ title: Title; offer: Offer }>(
        "/title/" + id + "?country=" + p.country + "&season=" + season,
      ),
  });
  const t = details.data?.title || initial;
  const update = (patch: Partial<Profile>) => set(patch, t);

  const done = complete(t, p);
  const [story, reveal] = useState("");
  const [scheduling, plan] = useState(planImmediately || !!p.plans[id]);
  const available = connected && t.series ? details.data?.offer : (details.data?.offer ?? offer);
  const upcoming =
    t.date > localDay() ? t.date : t.episodes.find((ep) => ep.date > localDay())?.date;
  const [notice, say] = useState("");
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
  return (
    <>
      <View
        style={{
          marginHorizontal: -gutter,
          minHeight: Math.min(480, Math.max(318, width * 0.66)),
          justifyContent: "flex-end",
          backgroundColor: accent + "15",
          overflow: "hidden",
        }}
      >
        <Art uri={t.image || t.poster} />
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
        <View style={{ paddingHorizontal: gutter, paddingTop: 115, gap: 8 }}>
          <T
            color={accent}
            weight="heavy"
            size={12}
            style={{ letterSpacing: 1.6, textShadowColor: "#000", textShadowRadius: 6 }}
          >
            {t.series ? "SERIES" : "MOVIE"}
            {t.year ? "   /   " + t.year : ""}
          </T>
          <T
            variant="title"
            accessibilityRole="header"
            size={width > 800 ? 48 : 32}
            style={{
              lineHeight: width > 800 ? 56 : 39,
              textShadowColor: "black",
              textShadowRadius: 12,
            }}
          >
            {t.name}
          </T>
          <T color="#e4e4ec" weight="bold">
            {[
              t.rating && "★ " + t.rating,
              t.lang || t.origin,
              t.series
                ? t.episodes.length &&
                  (t.episodes.at(-1)?.s === 1 ? "1 season" : t.episodes.at(-1)?.s + " seasons")
                : t.minutes && time(t.minutes),
              t.genres.slice(0, 2).join(" / "),
            ]
              .filter(Boolean)
              .join("   ·   ")}
          </T>
        </View>
      </View>
      <View style={{ gap: 12 }}>
        {p.immersive && (
          <LinearGradient
            colors={[accent + "15", "transparent"]}
            pointerEvents="none"
            style={{ position: "absolute", left: -gutter, right: -gutter, height: 300, top: -22 }}
          />
        )}
        <View style={wrap}>
          {canWatch && !done && (
            <Button
              primary
              style={{ backgroundColor: accent }}
              icon={Check}
              text={t.series ? "Watched " + label(t, current) : "Seen it"}
              on={() => record(current + 1)}
            />
          )}
          {!rec && canWatch && <Button text="Watching" icon={Eye} on={() => record(0)} />}
          {done && (
            <T color={accent} weight="bold">
              {t.series ? "Caught up" : "Watched"}
            </T>
          )}
          {t.series && !!t.episodes.length && (
            <Button
              text="Episodes"
              icon={ListVideo}
              active={expanded}
              on={() => expand(!expanded)}
            />
          )}
          {!!rec && !t.series && (
            <Button
              text="Progress"
              icon={expanded ? ChevronUp : ChevronDown}
              on={() => expand(!expanded)}
            />
          )}
          {loading && !t.overview && <T color={dim}>Loading details…</T>}
          {!loading && t.series && !t.episodes.length && (
            <T color={dim}>Episode dates unavailable</T>
          )}
        </View>
        {expanded && (
          <View style={{ gap: 14, backgroundColor: accent + "10", borderRadius: 18, padding: 16 }}>
            {t.series && !!t.episodes.length && (
              <>
                <T weight="bold">
                  {current} of {t.episodes.length} episodes watched
                </T>
                <Chips
                  values={[...new Set(t.episodes.map((ep) => "S" + ep.s))]}
                  chosen={["S" + season]}
                  on={(v) => pick(Number(v.slice(1)))}
                />
                <T color={dim} size={13}>
                  Tap the last episode you finished to include all earlier ones.
                </T>
                <View style={wrap}>
                  {t.episodes.map((ep, i) =>
                    ep.s !== season ? null : !ep.date || ep.date > localDay() ? (
                      <T key={i} color={dim}>
                        E{ep.e} · {ep.date ? dateLabel(ep.date) : "TBA"}
                      </T>
                    ) : (
                      <Button
                        key={i}
                        active={i < current}
                        text={"E" + ep.e}
                        icon={i < current ? Check : undefined}
                        on={() => record(i + 1)}
                      />
                    ),
                  )}
                </View>
                {canWatch && current + 1 < t.episodes.length && (
                  <Button
                    text="Mark all aired episodes watched"
                    on={() => {
                      const future = t.episodes.findIndex(
                        (ep, i) => i >= current && (!ep.date || ep.date > localDay()),
                      );
                      record(future < 0 ? t.episodes.length : future);
                    }}
                  />
                )}
              </>
            )}
            {!!rec && (
              <View style={wrap}>
                {!done && (
                  <Button
                    small
                    text={p.paused.includes(id) ? "Resume tracking" : "Pause tracking"}
                    on={() => update({ paused: toggle(p.paused, id) })}
                  />
                )}
                {current > 0 && t.series && (
                  <Button small text="Undo last" on={() => record(current - 1)} />
                )}
                <Button
                  small
                  text="Clear progress"
                  on={() => {
                    const progress = { ...p.progress };
                    delete progress[id];
                    update({ progress, paused: p.paused.filter((x) => x !== id) });
                    expand(false);
                    pick(undefined);
                  }}
                />
              </View>
            )}
          </View>
        )}
        <View style={{ ...wrap, gap: 8 }}>
          <Button
            icon={queued ? Check : Plus}
            active={queued}
            text={queued ? "In queue" : "Queue"}
            on={() => act.queue(t)}
          />
          <Button
            name={saved ? "Unsave" : "Save"}
            icon={Bookmark}
            active={saved}
            on={() => act.save(t)}
          />
          <Button
            name="Loved it"
            active={liked}
            icon={Heart}
            on={() => update({ liked: toggle(p.liked, id) })}
          />
          <Button
            name={following ? "Unfollow releases" : "Follow releases"}
            icon={Bell}
            active={following}
            on={() => {
              if (following && upcoming) {
                void cancel(id + upcoming);
                say("");
              }
              update({ following: toggle(p.following, id) });
              act.note(following ? "Unfollowed releases" : "Following new releases");
            }}
          />
        </View>
      </View>

      {!!t.overview && (
        <T color="#d9d9e1" size={15} style={{ lineHeight: 24 }}>
          {t.overview}
        </T>
      )}
      <View style={wrap}>
        <Button icon={Play} text="Trailer" on={() => act.trailer(t)} />
        <Button
          icon={CalendarDays}
          text={scheduling ? "Hide planner" : "Schedule"}
          on={() => plan(!scheduling)}
        />
      </View>
      {scheduling && <Plan t={t} p={p} update={update} />}
      {upcoming && (
        <View style={wrap}>
          <T color={accent}>
            {t.date === upcoming ? "Premiere" : "Next release"} · {dateLabel(upcoming)}
          </T>
          <Button
            small
            text="Remind me on release day"
            on={async () => {
              const ok = await remind(
                id + upcoming,
                t.name + " · release day",
                Date.parse(upcoming + "T09:00:00"),
              ).catch(() => false);
              update({ following: Array.from(new Set([...p.following, id])) });
              say(
                ok
                  ? Platform.OS === "web"
                    ? "9 AM reminder set while this tab stays open."
                    : "9 AM local reminder set."
                  : "Added to reminders. Device notifications unavailable.",
              );
            }}
          />
          {!!notice && <T color={dim}>{notice}</T>}
        </View>
      )}
      <Section title={"Where to watch · " + countries[p.country]}>
        {available ? (
          <>
            {(["included", "rent", "buy"] as const).map((k) =>
              available[k]?.length ? (
                <View key={k} style={wrap}>
                  <T color={dim}>{k === "included" ? "Included" : k === "rent" ? "Rent" : "Buy"}</T>
                  {available[k].map((v) => (
                    <T weight="bold" key={v} color={p.services.includes(v) ? lime : "#fff"}>
                      {v}
                    </T>
                  ))}
                </View>
              ) : null,
            )}
            {!available.included.length && <T>No confirmed subscription listing.</T>}
            {!!available.url && (
              <Button text="View options on TMDB" on={() => open(available.url)} />
            )}
          </>
        ) : (
          <View style={wrap}>
            <T color={dim}>
              {details.isFetching ? "Checking listings…" : "No confirmed listings."}
            </T>
            <Button
              icon={ExternalLink}
              text="Check JustWatch"
              on={() =>
                open(
                  "https://www.justwatch.com/" +
                    (p.country === "GB" ? "uk" : p.country.toLowerCase()) +
                    "/search?q=" +
                    encodeURIComponent(t.name),
                )
              }
            />
          </View>
        )}
        {connected && (
          <T color={dim} size={12}>
            Streaming availability via JustWatch{t.series ? " · Season " + season : ""}
          </T>
        )}
      </Section>
      {(!!t.cast.length || !!t.director) && (
        <Section title="Cast">
          <Chips values={t.cast} chosen={p.actors} on={actor} />
          {!!t.director && <T color={dim}>Directed by {t.director}</T>}
        </Section>
      )}
      <Collection title={t} p={p} accent={accent} show={act.show} />
      {lore[world] && (
        <Section title="Explore the world">
          {lore[world].map(([tag, q, answer, source]) => (
            <View key={q} style={{ gap: 8 }}>
              <T color={accent} size={12}>
                {tag}
              </T>
              <Button text={q} on={() => reveal(story === q ? "" : q)} />
              {story === q && (
                <>
                  <T>{answer}</T>
                  {source && <Button text="Read the source" small on={() => open(source)} />}
                </>
              )}
            </View>
          ))}
        </Section>
      )}
      <Related title={t} p={p} act={act} />
      <Button
        text={p.hidden.includes(id) ? "Restore recommendations" : "Not for me"}
        plain
        on={() => {
          update({ hidden: toggle(p.hidden, id) });
          close();
        }}
      />
    </>
  );
}
