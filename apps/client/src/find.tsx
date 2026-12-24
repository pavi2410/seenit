import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, ScrollView, View, type TextInput } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { SlidersHorizontal, Sparkles } from "lucide-react-native";
import { localDay, rank, type Title } from "@seenit/core";
import { useActions } from "./actions";
import { useTitles } from "./catalogue";
import { dateLabel, genres, toggle, useLibrary } from "./data";
import { PosterGrid } from "./loading";
import { Poster } from "./posters";
import { Shell, useFrame } from "./shell";
import { Sheet } from "./title-controls";
import { bulb, dim } from "./tokens";
import { Button, Chips, Input, Rail, T, row, wrap } from "./ui";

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
const anyLength = "Any length";

export function Find() {
  const { person, search: focusSearch } = useLocalSearchParams<{
    person?: string;
    search?: string;
  }>();
  const actor = typeof person === "string" ? person : "";
  const act = useActions();
  const { gutter, content, gap, cols, poster, wide } = useFrame();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const [query, search] = useState("");
  const [term, commit] = useState("");
  const [category, filter] = useState("All");
  const [genre, select] = useState("");
  const [limit, limitTo] = useState(anyLength);
  const [spoken, speak] = useState("");
  const [unseen, onlyUnseen] = useState(false);
  const [filtering, showFilters] = useState(false);
  const [pickIndex, choose] = useState(0);
  const [checked, checkMore] = useState(8);
  const [visible, limitGrid] = useState(30);
  const typed = query.trim();
  const searching = !!typed;

  // The tab can already be mounted when a shortcut requests the search field.
  useFocusEffect(
    useCallback(() => {
      if (actor || focusSearch !== "1") return;
      const request = requestAnimationFrame(() => {
        scroll.current?.scrollTo({ y: 0, animated: false });
        field.current?.focus();
        router.setParams({ search: undefined });
      });
      return () => cancelAnimationFrame(request);
    }, [actor, focusSearch]),
  );
  useEffect(() => {
    const t = setTimeout(() => commit(typed), 350);
    return () => clearTimeout(t);
  }, [typed]);
  useEffect(() => checkMore(8), [term]);
  useEffect(() => limitGrid(30), [query, category, genre, spoken, limit, unseen, actor]);

  const filterCount =
    Number(!!spoken) + Number(!!genre) + Number(limit !== anyLength) + Number(unseen);
  const titles = useTitles({
    term,
    actor,
    checked,
    detailed:
      searching &&
      term === typed &&
      (!!genre ||
        !!spoken ||
        limit !== anyLength ||
        !["All", "Movies", "Series"].includes(category)),
  });
  const { p, today, items, matches, hits, releases, browse, needDetails } = titles;
  const { set, extra } = useLibrary();
  const finding = titles.loading || typed !== term || titles.hydrating;

  const inCategory = (t: Title) =>
    category === "All" ||
    (category === "Movies" && !t.series) ||
    (category === "Series" && t.series) ||
    (category === "Bollywood" && t.lang === "Hindi") ||
    (category === "Hollywood" && t.lang === "English") ||
    (category === "Global" &&
      (t.lang
        ? !["English", "Hindi"].includes(t.lang)
        : !!t.origin && !["India", "United States"].includes(t.origin))) ||
    (category === "Upcoming" && releases.some((r) => r.t.id === t.id)) ||
    (category === "Recent" && t.date <= today && t.date >= localDay(Date.now() - 365 * 86400000));
  const found = items.filter((t) => {
    if (!matches(t) && t.name.toLowerCase() !== typed.toLowerCase()) return false;
    if (limit !== anyLength && (!t.minutes || t.minutes > parseInt(limit))) return false;
    if (spoken && spoken !== t.lang) return false;
    if (unseen && (p.progress[t.id] || p.liked.includes(t.id))) return false;
    const hit = [t.name, ...t.cast, t.director, t.lang]
      .join(" ")
      .toLowerCase()
      .includes(typed.toLowerCase());
    return (
      (!actor || t.cast.includes(actor)) &&
      (hit || (searching && !!term && term === typed && hits.has(t.id))) &&
      (!genre || t.genres.includes(genre)) &&
      inCategory(t)
    );
  });
  if (searching) {
    const score = (t: Title) =>
      t.name.toLowerCase() === typed.toLowerCase()
        ? 0
        : t.name.toLowerCase().startsWith(typed.toLowerCase())
          ? 1
          : 2;
    found.sort((a, b) => score(a) - score(b));
  }
  const ranked = rank(items, p);
  const unwatched = ranked.filter((r) => found.includes(r.t));
  const idle = !searching && !actor && category === "All" && !filterCount;

  function clear() {
    speak("");
    limitTo(anyLength);
    select("");
    onlyUnseen(false);
  }
  const width = wide ? poster : Math.min(132, content * 0.34);
  const rail = (title: string, list: Title[], detail?: (t: Title) => string) =>
    list.length > 0 && (
      <Rail title={title} gutter={gutter} gap={gap} step={(width + gap) * 3}>
        {list.slice(0, 14).map((t) => (
          <Poster key={t.id} t={t} p={p} act={act} width={width} detail={detail?.(t)} />
        ))}
      </Rail>
    );
  const suggested = ranked.filter((r) => matches(r.t)).map((r) => r.t);
  const favourite =
    p.actors[0] ||
    ranked
      .find(
        (x) =>
          x.reason.startsWith("More with ") &&
          ranked.filter((r) => r.reason === x.reason).length > 1,
      )
      ?.reason.slice(10);

  return (
    <Shell tab="Find" titles={titles} act={act} scroll={scroll}>
      <View style={{ paddingHorizontal: gutter, paddingTop: 12, gap: wide ? 40 : 30 }}>
        <View style={{ gap: 16 }}>
          <T variant="title" size={wide ? 48 : 38} accessibilityRole="header">
            {actor || "Find"}
          </T>
          {actor ? (
            <View style={wrap}>
              <Button
                small
                text={p.actors.includes(actor) ? "Favourite actor" : "Add to favourites"}
                active={p.actors.includes(actor)}
                on={() => set({ actors: toggle(p.actors, actor) })}
              />
              <Button
                small
                text="View profile"
                on={() => router.push({ pathname: "/actor/[name]", params: { name: actor } })}
              />
              <Button small text="All titles" on={() => router.setParams({ person: undefined })} />
            </View>
          ) : (
            <Input
              ref={field}
              accessibilityLabel="Search titles, cast or IMDb ID"
              placeholder="Titles, cast or IMDb ID"
              value={query}
              onChangeText={search}
              autoCorrect={false}
              returnKeyType="search"
              style={{ minHeight: 54, borderRadius: 27, maxWidth: 720 }}
            />
          )}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -gutter }}
            contentContainerStyle={{ gap: 8, paddingHorizontal: gutter }}
          >
            {categories.map((c) => (
              <Button small key={c} text={c} active={c === category} on={() => filter(c)} />
            ))}
          </ScrollView>
          <View style={wrap}>
            <Button
              small
              plain
              icon={SlidersHorizontal}
              text={filterCount ? "Filters (" + filterCount + ")" : "Filters"}
              on={() => showFilters(true)}
              style={{ marginLeft: -15 }}
            />
            {!!unwatched.length && (
              <Button
                small
                plain
                icon={Sparkles}
                text="Pick for me"
                on={() => {
                  act.show(unwatched[pickIndex % unwatched.length].t);
                  choose(pickIndex + 1);
                }}
              />
            )}
            {!!actor && !!unwatched.length && (
              <Button
                small
                plain
                text="Queue unseen"
                on={() => {
                  const add = unwatched.map((r) => r.t);
                  set({ queue: [...new Set([...p.queue, ...add.map((t) => t.id)])] });
                  useLibrary.setState({
                    extra: [...new Map([...extra, ...add].map((t) => [t.id, t])).values()],
                  });
                  act.note("Queued unseen titles");
                }}
              />
            )}
            {finding && !!found.length && (
              <ActivityIndicator accessibilityLabel="Finding titles" color={bulb} />
            )}
          </View>
          {titles.unavailable && (
            <T color={bulb}>Live listings are unavailable. Showing the public catalogue.</T>
          )}
          {titles.paused && <T color={dim}>You’re offline. Showing saved titles.</T>}
          {!finding && (browse.isError || browse.data?.pages.some((page) => page.partial)) && (
            <View style={wrap}>
              <T color={dim}>Some online results didn’t load.</T>
              <Button small text="Retry" on={() => void browse.refetch()} />
            </View>
          )}
          {needDetails && (spoken || category === "Bollywood" || category === "Hollywood") && (
            <T color={dim}>Only results with a confirmed language are shown.</T>
          )}
        </View>
        {idle && (
          <>
            {!!favourite &&
              rail(
                "More with " + favourite,
                suggested.filter((t) => t.cast.includes(favourite)),
              )}
            {rail(
              "New releases",
              items
                .filter(
                  (t) =>
                    matches(t) &&
                    t.date <= today &&
                    t.date >= localDay(Date.now() - 365 * 86400000),
                )
                .sort((a, b) => b.date.localeCompare(a.date)),
            )}
            {rail(
              "Bollywood favourites",
              suggested.filter((t) => t.lang === "Hindi"),
            )}
            {rail(
              "Coming soon",
              items.filter((t) => t.date > today).sort((a, b) => a.date.localeCompare(b.date)),
              (t) => dateLabel(t.date),
            )}
          </>
        )}
        <View style={{ gap: 16 }}>
          {idle && (
            <T variant="heading" size={20}>
              Everything
            </T>
          )}
          {found.length ? (
            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "flex-start",
                columnGap: gap,
                rowGap: 26,
              }}
            >
              {found.slice(0, visible).map((t) => (
                <Poster key={t.id} t={t} width={poster} p={p} act={act} />
              ))}
            </View>
          ) : finding ? (
            <PosterGrid label="Loading titles" width={poster} cols={cols} gap={gap} rows={2} />
          ) : browse.isError || titles.paused ? null : (
            <View style={{ gap: 14, alignItems: "flex-start" }}>
              <T color={dim} size={16}>
                {searching ? "No match for “" + typed + "”." : "No titles match these filters."}
              </T>
              {(filterCount > 0 || category !== "All") && (
                <Button
                  small
                  text="Clear filters"
                  on={() => {
                    clear();
                    filter("All");
                  }}
                />
              )}
            </View>
          )}
          {!finding && needDetails && titles.unchecked && (
            <Button text="Check more matches" on={() => checkMore(checked + 8)} />
          )}
          {found.length > visible ? (
            <Button text="Show more" on={() => limitGrid(visible + 30)} />
          ) : browse.isFetchingNextPage ? (
            <PosterGrid label="Loading more titles" width={poster} cols={cols} gap={gap} />
          ) : (
            browse.hasNextPage &&
            !searching && <Button text="Load more titles" on={() => void browse.fetchNextPage()} />
          )}
        </View>
      </View>
      {filtering && (
        <Sheet title="Filters" close={() => showFilters(false)}>
          <View style={{ gap: 14, paddingTop: 10 }}>
            <T weight="bold">Genre</T>
            <Chips values={genres} chosen={[genre]} on={(v) => select(genre === v ? "" : v)} />
            <T weight="bold">Original language</T>
            <Chips
              values={[...new Set(items.map((t) => t.lang).filter(Boolean))]}
              chosen={[spoken]}
              on={(v) => speak(spoken === v ? "" : v)}
            />
            <T weight="bold">Movie or episode length</T>
            <Chips
              values={[anyLength, "30 min", "60 min", "120 min"]}
              chosen={[limit]}
              on={limitTo}
            />
            <T weight="bold">Watch history</T>
            <Chips
              values={["Unseen only"]}
              chosen={unseen ? ["Unseen only"] : []}
              on={() => onlyUnseen(!unseen)}
            />
            <View style={{ ...row, gap: 8, marginTop: 10 }}>
              <Button text="Clear" on={clear} />
              <Button
                primary
                text={finding ? "Show results" : "Show " + found.length + " titles"}
                on={() => showFilters(false)}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </Sheet>
      )}
    </Shell>
  );
}
