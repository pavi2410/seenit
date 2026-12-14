import { Collection } from "./collection";
import { View, Platform } from "react-native";
import { useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery } from "@tanstack/react-query";
import { Bookmark, Check, Plus, Play, Heart, Bell, CalendarDays } from "lucide-react-native";
import { complete, localDay, progress, type Offer, type Title, type Profile } from "@seenit/core";
import { useLibrary, api, countries, time, label, stamp, toggle, dateLabel } from "./data";
import { T, Button, Input, Chips, Section, Art, wrap, open, dim, lime } from "./ui";
import { remind, cancel } from "./device";
import type { Actions } from "./home";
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
}: {
  initial: Title;
  connected: boolean;
  planImmediately: boolean;
  act: Actions;
  actor: (v: string) => void;
  offer?: Offer;
  close: () => void;
}) {
  const { p, set } = useLibrary();
  const id = initial.id;
  const rec = p.progress[id];
  const [season, pick] = useState(initial.episodes[rec?.index ?? 0]?.s || 1);
  const details = useQuery({
    queryKey: ["detail", id, season, p.country],
    enabled: connected,
    queryFn: () =>
      api<{ title: Title; offer: Offer }>(
        "/title/" + id + "?country=" + p.country + "&season=" + season,
      ),
  });
  const t = details.data?.title || initial;
  const update = (patch: Partial<Profile>) => set(patch, t);
  const [min, edit] = useState(String(rec?.minute ?? 0));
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
  const accent = p.immersive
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
  function record(index: number, minute = 0) {
    const patch = progress(p, t, index, minute);
    if (!patch.plans[id]) void cancel(id);
    update(patch);
    edit(String(minute));
  }
  const current = rec?.index || 0;
  const next = t.episodes[current];
  const canWatch = t.series
    ? !!next?.date && next.date <= localDay()
    : !!t.date && t.date <= localDay();
  const saved = p.saved.includes(id),
    queued = p.queue.includes(id),
    liked = p.liked.includes(id),
    following = p.following.includes(id);
  return (
    <>
      <View style={{ margin: -22, marginBottom: 0, height: 248 }}>
        <Art uri={t.image} />
        <LinearGradient
          colors={["transparent", accent + "26", "#14151a"]}
          style={{ flex: 1, justifyContent: "flex-end", paddingHorizontal: 22, paddingBottom: 5 }}
        >
          <T
            variant="title"
            accessibilityRole="header"
            size={30}
            style={{ textShadowColor: "black", textShadowRadius: 10 }}
          >
            {t.name}
          </T>
        </LinearGradient>
      </View>
      <T color={accent} weight="bold">
        {[
          t.year,
          t.lang,
          t.series ? "Series" : time(t.minutes),
          t.genres.slice(0, 2).join(" / "),
          t.rating && "★ " + t.rating,
        ]
          .filter(Boolean)
          .join("   ·   ")}
      </T>
      <T color="#d2d2da" style={{ lineHeight: 23 }}>
        {t.overview}
      </T>
      <View style={wrap}>
        <Button
          primary
          style={{ backgroundColor: accent }}
          icon={queued ? Check : Plus}
          text={queued ? "In queue" : "Add to queue"}
          on={() => act.queue(t)}
        />
        <Button icon={Play} text="Trailer" on={() => act.trailer(t)} />
        <Button
          icon={Bookmark}
          active={saved}
          name={saved ? "Unsave" : "Save"}
          on={() => act.save(t)}
        />
        <Button
          name="Loved it"
          active={liked}
          icon={Heart}
          on={() => update({ liked: toggle(p.liked, id) })}
        />
        <Button
          text={scheduling ? "Hide planner" : "Schedule"}
          active={scheduling}
          icon={CalendarDays}
          on={() => plan(!scheduling)}
        />
        <Button
          small
          text={following ? "Following" : "Follow releases"}
          icon={Bell}
          active={following}
          on={() => {
            if (following && upcoming) {
              void cancel(id + upcoming);
              say("");
            }
            update({ following: toggle(p.following, id) });
          }}
        />
      </View>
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
      {scheduling && <Plan t={t} p={p} update={update} />}
      <Section title={"Where to watch · " + countries[p.country]}>
        {available ? (
          <>
            {!connected && (
              <T color={dim} size={12}>
                Sample offers for preview · Connect TMDB for current availability
              </T>
            )}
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
          <T color={dim}>{details.isFetching ? "Checking listings…" : "No confirmed listings."}</T>
        )}
        <T size={12} color={dim}>
          {connected ? "Streaming availability via JustWatch" : "Illustrative only"}{" "}
          {t.series ? "· Season " + season : ""}
        </T>
      </Section>
      <Section
        title={
          done
            ? t.series
              ? "Caught up"
              : "Watched"
            : t.series
              ? "Progress · " + label(t, current)
              : "Progress"
        }
      >
        {!done && canWatch && (
          <View style={wrap}>
            <Button
              text={t.series ? "Episode watched" : "Seen it"}
              icon={Check}
              primary
              on={() => record(current + 1)}
            />
            <Input
              accessibilityLabel="Minutes watched"
              value={min}
              onChangeText={edit}
              keyboardType="number-pad"
              style={{ width: 66 }}
            />
            <Button
              text="Save minutes"
              on={() => {
                if (/^\d+$/.test(min))
                  record(current, Math.min(Number(min), t.minutes ? t.minutes - 1 : 1440));
              }}
            />
          </View>
        )}
        {!!rec && (
          <View style={wrap}>
            <T color={dim}>
              {rec.minute
                ? time(rec.minute) + " watched"
                : t.series
                  ? rec.index + " episodes watched"
                  : done
                    ? "Completed"
                    : "Started"}
            </T>
            {!done && (
              <Button
                small
                text={p.paused.includes(id) ? "Resume tracking" : "Pause tracking"}
                on={() => update({ paused: toggle(p.paused, id) })}
              />
            )}
            {current > 0 && <Button small text="Undo last" on={() => record(current - 1)} />}
            <Button
              small
              text="Clear progress"
              on={() => {
                const progress = { ...p.progress };
                delete progress[id];
                update({ progress });
                edit("0");
              }}
            />
          </View>
        )}
        {t.series && (
          <>
            <Chips
              values={[...new Set(t.episodes.map((ep) => "S" + ep.s))]}
              chosen={["S" + season]}
              on={(v) => pick(Number(v.slice(1)))}
            />
            <T size={12} color={dim}>
              Choose the last episode you finished to mark everything through it watched.
            </T>
            <View style={wrap}>
              {t.episodes.map((ep, i) =>
                ep.s !== season ? null : !ep.date || ep.date > localDay() ? (
                  <T key={i}>
                    E{ep.e} · {ep.date ? dateLabel(ep.date) : "TBA"}
                  </T>
                ) : (
                  <Button
                    small
                    key={i}
                    active={i < current}
                    text={"E" + ep.e}
                    on={() => record(i + 1)}
                  />
                ),
              )}
            </View>
          </>
        )}
      </Section>
      <Section title="Cast">
        <Chips values={t.cast} chosen={p.actors} on={actor} />
        {!!t.director && <T color={dim}>Directed by {t.director}</T>}
      </Section>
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
