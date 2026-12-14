import { ArtworkLink } from "./artwork-motion";
import { Account, Inbox } from "./account";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  View,
  Pressable,
  Modal,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  House,
  Compass,
  ListVideo,
  CalendarDays,
  LibraryBig,
  Search,
  Bell,
  Clapperboard,
  X,
  ChevronUp,
  ChevronDown,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from "lucide-react-native";
import { Host, Switch } from "@expo/ui";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { fresh, rank, localDay, complete, continuing, type Offer, type Title } from "@seenit/core";
import {
  api,
  url,
  catalog,
  useLibrary,
  label,
  stamp,
  toggle,
  countries,
  services,
  dateLabel,
} from "./data";
import { Button, Art, Input, Section, T, Chips, lime, ink, dim, panel, row, wrap } from "./ui";
import { ListRow, PosterGrid } from "./loading";
import { Install } from "./install";
import { Home, Poster } from "./home";
import { useHealth, useActions } from "./actions";
import { discover, lookup, imdb } from "./cinemeta";
import { cancel, remind, snapshots } from "./device";
const pages = ["Home", "Discover", "Queue", "Calendar", "Library"];
const icons = [House, Compass, ListVideo, CalendarDays, LibraryBig];
const categories = [
  "All",
  "Movies",
  "Series",
  "Bollywood",
  "Hollywood",
  "Global",
  "Recent",
  "Upcoming",
];
const genres = [
  "Action",
  "Adventure",
  "Drama",
  "Comedy",
  "Thriller",
  "Sci-Fi",
  "Romance",
  "Mystery",
  "Fantasy",
  "Crime",
  "Horror",
  "Animation",
];
const languages = [
  "English",
  "Hindi",
  "Tamil",
  "Telugu",
  "Malayalam",
  "Korean",
  "Japanese",
  "Spanish",
  "Persian",
];
type Remote = { titles: Title[]; offers: Record<string, Offer>; services: string[] };
function Toggle({ text, value, on }: { text: string; value: boolean; on: (v: boolean) => void }) {
  return (
    <View style={{ ...row, justifyContent: "space-between" }}>
      <T>{text}</T>
      <Host matchContents colorScheme="dark">
        <Switch value={value} onValueChange={on} />
      </Host>
    </View>
  );
}
const paths = ["/", "/discover", "/queue", "/calendar", "/library"] as const;
export function Screen({ page }: { page: 0 | 1 | 2 | 3 | 4 }) {
  const { person, search: focusSearch } = useLocalSearchParams<{
    person?: string;
    search?: string;
  }>();
  const actor = typeof person === "string" ? person : "";
  const { width } = useWindowDimensions(),
    small = width < 800;
  const w = Math.min(1380, width - (small ? 32 : Math.round(width * 0.096)));
  const cols = small ? Math.max(2, Math.floor(w / 142)) : Math.max(4, Math.floor(w / 180));
  const [mode, modal] = useState(""),
    [category, filter] = useState("All"),
    [genre, select] = useState(""),
    [query, search] = useState(""),
    [lib, shelf] = useState("Saved");
  const [confirm, setConfirm] = useState(false);
  const actions = useActions();
  const { note, queue, toast } = actions;
  const act = {
    ...actions,
    show: (t: Title, plan = false) => {
      close();
      actions.show(t, plan);
    },
  };
  const { p, set, extra } = useLibrary();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [q, commit] = useState("");
  const [expanded, expand] = useState(false);
  const [limit, limitTo] = useState("Any length");
  const [spoken, speak] = useState("");
  const [unseen, onlyUnseen] = useState(false);
  const [pickIndex, choose] = useState(0);

  const [today, setToday] = useState(localDay());
  useEffect(() => {
    const t = setTimeout(() => commit(query.trim()), 350);
    return () => clearTimeout(t);
  }, [query]);
  useEffect(() => {
    const t = setInterval(() => setToday(localDay()), 60000);
    return () => clearInterval(t);
  }, []);
  const health = useHealth();
  const connected = !!health.data?.catalog;
  const byId = /^tt\d{5,12}$/i.test(q);
  const remote = useQuery({
    queryKey: ["titles", p.country, actor || q],
    enabled: connected && !byId,
    queryFn: ({ signal }) =>
      api<Remote>("/catalog?country=" + p.country + "&q=" + encodeURIComponent(actor || q), {
        signal,
      }),
  });
  const live = remote.data;
  const term = q;
  const browse = useInfiniteQuery({
    queryKey: ["cinemeta", term],
    enabled: (!connected || byId || remote.isError) && (page === 0 || page === 1 || page === 3),
    queryFn: ({ pageParam, signal }) => discover(term, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (last, _, offset) => (last.more ? offset + 50 : undefined),
    staleTime: 1000 * 60 * 20,
  });
  const results = browse.data?.pages.flatMap((page) => page.titles) ?? [];
  const searching = page === 1 && !!query.trim();
  const [visible, limitGrid] = useState(30);
  useEffect(() => limitGrid(30), [query, category, genre, spoken, limit, unseen, lib, actor]);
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
    queryFn: async () => {
      const result: { title: Title; offer: Offer }[] = [];
      for (let i = 0; i < tracked.length; i += 4) {
        const group = await Promise.all(
          tracked
            .slice(i, i + 4)
            .map((id) =>
              api<{ title: Title; offer: Offer }>("/title/" + id + "?country=" + p.country).catch(
                () => null,
              ),
            ),
        );
        for (const item of group) if (item) result.push(item);
      }
      return result;
    },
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
    queryFn: async ({ signal }) => {
      const titles: Title[] = [];
      for (let i = 0; i < missing.length && !signal.aborted; i += 4) {
        const batch = await Promise.all(
          missing.slice(i, i + 4).map((id) => lookup(id, signal).catch(() => null)),
        );
        for (const t of batch) if (t) titles.push(t);
      }
      return titles;
    },
  });
  // Search returns short records. Resolve details only when filtering needs them.
  const needDetails =
    searching &&
    !!term &&
    term === query.trim() &&
    !live &&
    (genre || spoken || limit !== "Any length" || !["All", "Movies", "Series"].includes(category));
  const [checked, checkMore] = useState(8);
  useEffect(() => checkMore(8), [term]);
  const hydrate = useQuery<Title[]>({
    queryKey: ["filter-details", term, checked],
    enabled: !!needDetails && !!results.length,
    placeholderData: (previous, old) => (old?.queryKey[1] === term ? previous : undefined),
    queryFn: async ({ signal }) => {
      const titles: Title[] = [];
      const pending = results.slice(0, checked).filter((t) => !t.overview);
      for (let i = 0; i < pending.length && !signal.aborted; i += 4) {
        const batch = await Promise.all(
          pending.slice(i, i + 4).map((t) => lookup(t.id, signal).catch(() => null)),
        );
        for (const t of batch) if (t) titles.push(t);
      }
      return titles;
    },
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
    offers(t)?.included.some((s) => p.services.includes(s));
  const allowed = items.filter(matches);
  const planned = items.filter((t) => p.plans[t.id]).sort((a, b) => p.plans[a.id] - p.plans[b.id]);
  const watching = items
    .filter((t) => continuing(t, p))
    .sort((a, b) => p.progress[b.id].at - p.progress[a.id].at);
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
  useEffect(() => {
    snapshots(first, week);
  }, [first, week]);
  function close() {
    modal("");
    setConfirm(false);
  }
  function navigate(i: number) {
    close();
    router.navigate(paths[i]);
    search("");
    filter("All");
    limitTo("Any length");
    speak("");
    expand(false);
    onlyUnseen(false);

    select("");
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  const tabs = pages.map((name, i) => {
    const Icon = icons[i];
    const color = page === i ? lime : dim;
    return (
      <Pressable
        key={name}
        accessibilityRole="tab"
        accessibilityState={{ selected: i === page }}
        onPress={() => navigate(i)}
        style={{
          ...row,
          flexDirection: small ? "column" : "row",
          gap: small ? 3 : 7,
          paddingVertical: 10,
          paddingHorizontal: small ? 2 : width < 1020 ? 3 : 12,
        }}
      >
        <Icon size={small ? 21 : 18} color={color} />
        <T color={color} size={small ? 11 : 14} weight="bold">
          {name}
        </T>
      </Pressable>
    );
  });
  const events = items
    .flatMap((t) => [
      ...(t.date > today ? [{ t, date: t.date, name: "Premiere" }] : []),
      ...t.episodes
        .filter((ep) => ep.date > today && t.date <= today)
        .slice(0, 1)
        .map((ep) => ({
          t,
          date: ep.date,
          name: ep.e === 1 ? "Season " + ep.s + " premiere" : "S" + ep.s + " E" + ep.e,
        })),
    ])
    .sort((a, b) => a.date.localeCompare(b.date));
  const hits = new Set((live?.titles ?? results).map((t) => t.id));
  const find = items.filter((t) => {
    if (!matches(t) && t.name.toLowerCase() !== query.trim().toLowerCase()) return false;
    if (limit !== "Any length" && (!t.minutes || t.minutes > parseInt(limit))) return false;
    if (spoken && spoken !== t.lang) return false;
    if (unseen && (p.progress[t.id] || p.liked.includes(t.id))) return false;
    const hit = [t.name, ...t.cast, t.director, t.lang]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase().trim());
    return (
      (!actor || t.cast.includes(actor)) &&
      (hit || (searching && !!term && q === query.trim() && hits.has(t.id))) &&
      (!genre || t.genres.includes(genre)) &&
      (category === "All" ||
        (category === "Movies" && !t.series) ||
        (category === "Series" && t.series) ||
        (category === "Bollywood" && t.lang === "Hindi") ||
        (category === "Hollywood" && t.lang === "English") ||
        (category === "Global" &&
          (t.lang
            ? !["English", "Hindi"].includes(t.lang)
            : !!t.origin && !["India", "United States"].includes(t.origin))) ||
        (category === "Upcoming" && events.some((e) => e.t.id === t.id)) ||
        (category === "Recent" &&
          t.date <= today &&
          t.date >= localDay(Date.now() - 365 * 86400000)))
    );
  });
  if (searching) {
    const score = (t: Title) =>
      t.name.toLowerCase() === query.trim().toLowerCase()
        ? 0
        : t.name.toLowerCase().startsWith(query.trim().toLowerCase())
          ? 1
          : 2;
    find.sort((a, b) => score(a) - score(b));
  }
  const filterCount =
    Number(!!spoken) + Number(!!genre) + Number(limit !== "Any length") + Number(unseen);
  const tonight = page === 1 ? rank(items, p).filter((r) => find.includes(r.t)) : [];
  const mine = items.filter(
    (t) =>
      (
        {
          Saved: p.saved.includes(t.id),
          Watching: continuing(t, p),
          History: !!p.progress[t.id],
          Finished: complete(t, p),
          Following: p.following.includes(t.id),
          Paused: p.paused.includes(t.id),
          Loved: p.liked.includes(t.id),
          Hidden: p.hidden.includes(t.id),
        } as Record<string, boolean>
      )[lib],
  );
  const restoring =
    trackedTitles.isLoading || recovered.isLoading || (!!tracked.length && health.isLoading);
  const catalogLoading = remote.isLoading || browse.isLoading || health.isLoading;
  const finding = catalogLoading || query.trim() !== q || hydrate.isFetching;
  const posterWidth = Math.floor((w + 16) / cols) - 16;
  function grid(ts: Title[], loading: boolean) {
    return ts.length ? (
      <View style={{ ...wrap, alignItems: "flex-start", gap: 16, rowGap: 26 }}>
        {ts.slice(0, visible).map((t) => (
          <Poster key={t.id} t={t} width={posterWidth} p={p} act={act} />
        ))}
        {ts.length > visible && <Button text="Show more" on={() => limitGrid(visible + 30)} />}
      </View>
    ) : loading ? (
      <PosterGrid
        label={page === 4 ? "Loading library" : "Loading titles"}
        width={posterWidth}
        cols={cols}
        rows={2}
      />
    ) : page === 1 && (browse.isError || browse.isPaused || remote.isPaused) ? null : (
      <T color={dim}>No titles here yet. Try another filter or explore Discover.</T>
    );
  }
  function line(t: Title, sub: string, actions?: React.ReactNode) {
    return (
      <View
        key={t.id}
        style={{ ...row, borderBottomWidth: 1, borderColor: panel, paddingBottom: 12 }}
      >
        <ArtworkLink id={t.id} radius={8} uri={mode ? "" : t.poster} onPress={() => act.show(t)}>
          {(node, press) => (
            <Pressable style={{ ...row, flex: 1 }} onPress={press}>
              <View
                ref={node}
                collapsable={false}
                style={{ width: 58, height: 80, borderRadius: 8, overflow: "hidden" }}
              >
                <Art uri={t.poster} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <T variant="title">{t.name}</T>
                <T size={13} color={dim}>
                  {sub}
                </T>
              </View>
            </Pressable>
          )}
        </ArtworkLink>
        {actions}
      </View>
    );
  }
  function reorder(i: number, j: number) {
    const list = p.queue.slice();
    list.splice(j, 0, ...list.splice(i, 1));
    set({ queue: list });
  }
  const preferences = (
    <>
      <T variant="heading" size={25}>
        Preferences
      </T>
      <Install />
      <Section title="Watching from">
        <Chips
          values={Object.values(countries)}
          chosen={[countries[p.country]]}
          on={(v) => set({ country: Object.keys(countries).find((k) => countries[k] === v)! })}
        />
      </Section>
      <Section title="Your subscriptions">
        <Chips
          values={[...new Set([...services, ...(live?.services ?? [])])]}
          chosen={p.services}
          on={(v) => set({ services: toggle(p.services, v) })}
        />
        {connected ? (
          <Toggle text="My services only" value={p.only} on={(v) => set({ only: v })} />
        ) : (
          <T color={dim}>Subscription filters need a connected streaming catalogue.</T>
        )}
      </Section>
      <Section title="Taste">
        <Chips
          values={["Movies", "Series", "Both"]}
          chosen={[p.format]}
          on={(v) => set({ format: v })}
        />
        <Chips values={genres} chosen={p.genres} on={(v) => set({ genres: toggle(p.genres, v) })} />
        <Chips
          values={languages}
          chosen={p.languages}
          on={(v) => set({ languages: toggle(p.languages, v) })}
        />
      </Section>
      <Toggle text="Title themes" value={p.immersive} on={(v) => set({ immersive: v })} />
      {!!url && <Account />}
      {p.sample && (
        <Button
          text={confirm ? "Confirm clear library and plans" : "Start fresh without demo history"}
          on={() => {
            if (!confirm) return setConfirm(true);
            Object.keys(p.plans).forEach((k) => void cancel(k));
            set({
              ...fresh(),
              services: p.services,
              country: p.country,
              format: p.format,
              genres: p.genres,
              languages: p.languages,
              only: p.only,
            });
            close();
          }}
        />
      )}
      <Button primary text="Done" on={close} />
    </>
  );
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ink }}>
      <View
        style={{
          ...row,
          alignSelf: "center",
          width: w,
          justifyContent: "space-between",
          height: small ? 66 : 84,
        }}
      >
        <Pressable onPress={() => navigate(0)} style={{ ...row, gap: 8 }}>
          <View style={{ backgroundColor: lime, borderRadius: 10, padding: 6 }}>
            <Clapperboard size={22} color={ink} strokeWidth={2.5} />
          </View>
          <T weight="heavy" size={24}>
            SeenIt
          </T>
        </Pressable>
        {!small && <View style={{ ...row, gap: width > 1100 ? 16 : 6 }}>{tabs}</View>}
        <View style={{ ...row, gap: small ? 2 : 6 }}>
          <Button
            icon={Search}
            plain
            name="Search"
            on={() => {
              router.push({ pathname: "/discover", params: { search: "1" } });
            }}
          />
          <Button plain name="Reminders" icon={Bell} on={() => modal("alerts")} />
          <Button
            icon={Settings2}
            name="Preferences"
            on={() => modal("prefs")}
            style={{ borderRadius: 24, backgroundColor: "#262931" }}
          />
        </View>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ alignItems: "center", paddingBottom: 55 }}>
        <View style={{ width: w, gap: small ? 22 : 30, paddingTop: page ? 16 : 0 }}>
          {page > 0 && (
            <T variant="heading" size={32}>
              {actor || pages[page]}
            </T>
          )}
          {(health.isError || remote.isError) && (
            <T color="#efbc75">Live catalogue unavailable. Using the public catalogue.</T>
          )}
          {page === 0 && (
            <Home
              loading={catalogLoading || restoring}
              items={items}
              allowed={allowed}
              p={p}
              act={act}
              width={w}
            />
          )}
          {page === 1 && (
            <>
              {actor ? (
                <View style={wrap}>
                  <Button
                    text={p.actors.includes(actor) ? "Favourite actor" : "Favourite actor +"}
                    active={p.actors.includes(actor)}
                    on={() => set({ actors: toggle(p.actors, actor) })}
                  />
                  <Button
                    text="View profile"
                    on={() => router.push({ pathname: "/actor/[name]", params: { name: actor } })}
                  />
                  <Button text="All titles" on={() => router.replace("/discover")} />
                </View>
              ) : (
                <Input
                  placeholder="Search titles, cast or IMDb ID"
                  value={query}
                  onChangeText={search}
                  autoFocus={focusSearch === "1"}
                />
              )}
              <View style={{ gap: 13 }}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {categories.map((c) => (
                    <Button small key={c} text={c} active={c === category} on={() => filter(c)} />
                  ))}
                </ScrollView>
                <View style={wrap}>
                  <Button
                    small
                    icon={SlidersHorizontal}
                    text={filterCount ? "Filters · " + filterCount : "Filters"}
                    active={expanded || filterCount > 0}
                    on={() => expand(!expanded)}
                  />
                  {!!tonight.length && (
                    <Button
                      small
                      primary
                      icon={Sparkles}
                      text="Pick for me"
                      on={() => {
                        act.show(tonight[pickIndex % tonight.length].t);
                        choose(pickIndex + 1);
                      }}
                    />
                  )}
                  {!!actor && !!tonight.length && (
                    <Button
                      small
                      text="Queue unseen"
                      on={() => {
                        set({
                          queue: Array.from(new Set([...p.queue, ...tonight.map((r) => r.t.id)])),
                        });
                        useLibrary.setState({
                          extra: [
                            ...new Map(
                              [...extra, ...tonight.map((r) => r.t)].map((t) => [t.id, t]),
                            ).values(),
                          ],
                        });
                        note("Queued unseen titles");
                      }}
                    />
                  )}
                  {finding && !!find.length && (
                    <ActivityIndicator accessibilityLabel="Finding titles" color={lime} />
                  )}
                </View>
                {expanded && (
                  <View style={{ gap: 14, paddingTop: 6 }}>
                    <T weight="bold">Genre</T>
                    <Chips
                      values={genres}
                      chosen={[genre]}
                      on={(v) => select(genre === v ? "" : v)}
                    />
                    <T weight="bold">Original language</T>
                    <Chips
                      values={[...new Set(items.map((t) => t.lang).filter(Boolean))]}
                      chosen={[spoken]}
                      on={(v) => speak(spoken === v ? "" : v)}
                    />
                    <T weight="bold">Movie or episode length</T>
                    <Chips
                      values={["Any length", "30 min", "60 min", "120 min"]}
                      chosen={[limit]}
                      on={limitTo}
                    />
                    <View style={wrap}>
                      <Button small text="Unseen" active={unseen} on={() => onlyUnseen(!unseen)} />
                      <Button
                        small
                        text="Clear"
                        on={() => {
                          speak("");
                          limitTo("Any length");
                          select("");
                          onlyUnseen(false);
                        }}
                      />
                      <Button
                        small
                        primary
                        text={finding ? "Show results" : "Show " + find.length + " titles"}
                        on={() => expand(false)}
                      />
                    </View>
                  </View>
                )}
              </View>
              {(browse.isPaused || remote.isPaused) && (
                <T color={dim}>Offline · Showing available titles</T>
              )}
              {!finding && (browse.isError || browse.data?.pages.some((page) => page.partial)) && (
                <View style={wrap}>
                  <T color={dim}>Some online results are unavailable.</T>
                  <Button small text="Retry" on={() => void browse.refetch()} />
                </View>
              )}
              {!!needDetails &&
                (spoken || category === "Bollywood" || category === "Hollywood") && (
                  <T color={dim}>Only results with confirmed language information are shown.</T>
                )}
              {grid(find, finding)}
              {!finding && !!needDetails && results.length > checked && (
                <Button text="Check more matches" on={() => checkMore(checked + 8)} />
              )}
              {browse.isFetchingNextPage ? (
                <PosterGrid label="Loading more titles" width={posterWidth} cols={cols} />
              ) : (
                browse.hasNextPage &&
                find.length <= visible &&
                !searching && (
                  <Button text="Load more titles" on={() => void browse.fetchNextPage()} />
                )
              )}
            </>
          )}
          {page === 2 && (
            <Section title={"Up next · " + p.queue.length}>
              {!p.queue.length && <Button text="Find a title" on={() => navigate(1)} />}
              {p.queue.map((id, i) => {
                const t = items.find((x) => x.id === id);
                if (!t && restoring) return <ListRow key={id} label="Loading queued title" />;
                return (
                  t &&
                  line(
                    t,
                    p.plans[id] ? stamp(p.plans[id]) : label(t, p.progress[id]?.index || 0),
                    <View style={{ ...row, gap: 2 }}>
                      {i > 0 && (
                        <Button
                          small
                          name="Move up"
                          icon={ChevronUp}
                          on={() => reorder(i, i - 1)}
                        />
                      )}
                      {i < p.queue.length - 1 && (
                        <Button
                          small
                          name="Move down"
                          icon={ChevronDown}
                          on={() => reorder(i, i + 1)}
                        />
                      )}
                      <Button
                        small
                        name="Plan"
                        icon={CalendarDays}
                        on={() => {
                          act.show(t, true);
                        }}
                      />
                      <Button small name="Remove" icon={Trash2} on={() => queue(t)} />
                    </View>,
                  )
                );
              })}
            </Section>
          )}
          {page === 3 && (
            <>
              <Section title="Your plans">
                {planned.length ? (
                  planned.map((t) =>
                    line(t, (p.plans[t.id] < Date.now() ? "Missed · " : "") + stamp(p.plans[t.id])),
                  )
                ) : restoring && Object.keys(p.plans).length ? (
                  <ListRow label="Loading plans" />
                ) : (
                  <View style={{ gap: 12, alignItems: "flex-start" }}>
                    <T color={dim}>Choose a movie or episode and tap Schedule to plan a watch.</T>
                    <Button text="Choose from queue" on={() => navigate(2)} />
                  </View>
                )}
              </Section>
              <Section title="Coming soon">
                {events.length ? (
                  events.map(({ t, date, name }) =>
                    line(
                      t,
                      name + " · " + dateLabel(date),
                      <Button
                        small
                        text="Remind me"
                        on={async () => {
                          const enabled = await remind(
                            t.id + date,
                            t.name + " · " + name,
                            Date.parse(date + "T09:00:00"),
                          ).catch(() => false);
                          set({ following: Array.from(new Set([...p.following, t.id])) }, t);
                          note(
                            enabled
                              ? "Reminder set for 9 AM local time"
                              : "Following in the app. Device alerts unavailable.",
                          );
                        }}
                      />,
                    ),
                  )
                ) : catalogLoading || restoring ? (
                  <ListRow label="Loading upcoming releases" />
                ) : (
                  <T color={dim}>No confirmed dates.</T>
                )}
              </Section>
            </>
          )}
          {page === 4 && (
            <>
              <Chips
                values={[
                  "Saved",
                  "Watching",
                  "History",
                  "Loved",
                  "Finished",
                  "Following",
                  "Paused",
                  "Hidden",
                ]}
                chosen={[lib]}
                on={shelf}
              />
              {grid(mine, restoring)}
            </>
          )}
          <View style={{ ...wrap, justifyContent: "space-between", marginTop: 10 }}>
            <T size={12} color={dim}>
              {live ? "TMDB · JustWatch" : browse.data ? "Cinemeta" : "Saved catalogue"}
              {p.sample ? "   /   Demo profile" : ""}
            </T>
            <Button
              text={countries[p.country] + " · Preferences"}
              small
              on={() => modal("prefs")}
            />
          </View>
          {!!url && (
            <T color={dim} size={12}>
              This product uses the TMDB API but is not endorsed or certified by TMDB.
            </T>
          )}
        </View>
      </ScrollView>
      {small && (
        <View
          style={{ ...row, borderTopWidth: 1, borderColor: panel, justifyContent: "space-around" }}
        >
          {tabs}
        </View>
      )}
      {toast}
      <Modal visible={!!mode} transparent animationType="fade" onRequestClose={close}>
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "#000a",
          }}
        >
          <Pressable
            accessibilityLabel="Dismiss"
            style={{ position: "absolute", width: "100%", height: "100%" }}
            onPress={close}
          />
          <View
            style={{
              width: Math.min(width - 16, 600),
              maxHeight: "92%",
              borderRadius: 22,
              overflow: "hidden",
              backgroundColor: "#14151a",
            }}
          >
            <ScrollView
              key={mode}
              contentContainerStyle={{ padding: 22, gap: 21, paddingBottom: 42 }}
            >
              {mode === "prefs" ? (
                preferences
              ) : (
                <Section title="Reminders">
                  <Inbox
                    empty={!planned.length && !events.some((e) => p.following.includes(e.t.id))}
                    restoring={
                      restoring && (p.following.length > 0 || Object.keys(p.plans).length > 0)
                    }
                  />
                  {planned.map((t) => line(t, stamp(p.plans[t.id])))}
                  {events
                    .filter((e) => p.following.includes(e.t.id))
                    .map(({ t, name, date }) => line(t, name + " · " + dateLabel(date)))}
                  <Button text="Open calendar" on={() => navigate(3)} />
                </Section>
              )}
            </ScrollView>
            <Button
              name="Close"
              icon={X}
              on={close}
              style={{
                position: "absolute",
                right: 12,
                top: 12,
                backgroundColor: "#121319dc",
                borderRadius: 24,
              }}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
