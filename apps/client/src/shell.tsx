import { useState, type ComponentRef, type ReactNode, type RefObject } from "react";
import { Platform, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Bell, LibraryBig, Search, Settings2, TvMinimalPlay } from "lucide-react-native";
import { Inbox } from "./account";
import type { Actions } from "./actions";
import type { Titles } from "./catalogue";
import { countries, dateLabel, stamp, url } from "./data";
import { EdgeScrollView } from "./edge-scroll";
import { TitleRow } from "./posters";
import { Sheet } from "./title-controls";
import { bulb, dim, line, screen } from "./tokens";
import { Button, T, row, wrap } from "./ui";

const tabs = [
  { name: "Tonight", path: "/", icon: TvMinimalPlay },
  { name: "Find", path: "/find", icon: Search },
  { name: "Mine", path: "/mine", icon: LibraryBig },
] as const;
type Tab = (typeof tabs)[number]["name"];

export function useFrame() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 800;
  const edge = Math.max(wide ? Math.round(width * 0.048) : 18, insets.left, insets.right);
  const content = Math.min(1380, width - edge * 2);
  const gap = wide ? 20 : 14;
  const cols = wide
    ? Math.max(4, Math.floor(content / 180))
    : Math.max(2, Math.floor(content / 150));
  return {
    width,
    height,
    wide,
    content,
    gap,
    cols,
    gutter: (width - content) / 2,
    poster: Math.floor((content + gap) / cols) - gap,
  };
}

export function Shell({
  tab,
  titles,
  act,
  scroll,
  overArtwork = false,
  children,
}: {
  tab: Tab;
  titles: Titles;
  act: Actions;
  scroll: RefObject<ComponentRef<typeof ScrollView> | null>;
  overArtwork?: boolean;
  children: ReactNode;
}) {
  const { wide, content } = useFrame();
  const [open, show] = useState(false);
  const { p, planned, releases, restoring } = titles;
  const followed = releases.filter((r) => p.following.includes(r.t.id));
  const visit = (t: (typeof planned)[number]) => {
    show(false);
    act.show(t);
  };
  const navigation = (
    <View
      accessibilityRole="tablist"
      style={{
        ...row,
        gap: wide ? 8 : 0,
        justifyContent: "space-around",
        ...(wide ? {} : { borderTopWidth: 1, borderColor: line, paddingTop: 4 }),
      }}
    >
      {tabs.map(({ name, path, icon: Icon }) => {
        const selected = name === tab;
        const color = selected ? bulb : wide ? screen : dim;
        return (
          <Pressable
            key={name}
            accessibilityRole="tab"
            accessibilityLabel={name}
            accessibilityState={{ selected }}
            aria-selected={selected}
            onPress={() =>
              selected ? scroll.current?.scrollTo({ y: 0, animated: true }) : router.navigate(path)
            }
            style={({ pressed }) => ({
              ...row,
              flexDirection: wide ? "row" : "column",
              justifyContent: "center",
              gap: wide ? 8 : 3,
              minHeight: wide ? 44 : 54,
              paddingHorizontal: wide ? 14 : 22,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Icon size={wide ? 19 : 23} color={color} strokeWidth={selected ? 2.4 : 1.9} />
            <T color={color} size={wide ? 15 : 12} weight="bold">
              {name}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
      <EdgeScrollView
        ref={scroll}
        clearArtwork={overArtwork}
        keyboardShouldPersistTaps="handled"
        headerHeight={wide ? 80 : 60}
        header={
          <View
            style={{
              ...row,
              alignSelf: "center",
              width: content,
              justifyContent: "space-between",
            }}
          >
            <Pressable
              accessibilityRole="link"
              accessibilityLabel="SeenIt, go to Tonight"
              onPress={() => router.navigate("/")}
            >
              <T variant="title" size={wide ? 26 : 22}>
                SeenIt
              </T>
            </Pressable>
            {wide && navigation}
            <View style={{ ...row, gap: 0, marginRight: -12 }}>
              <Button plain name="Reminders" icon={Bell} on={() => show(true)} />
              <Button
                plain
                name="Preferences"
                icon={Settings2}
                on={() => router.push("/preferences")}
              />
            </View>
          </View>
        }
        footer={!wide && navigation}
      >
        {children}
        <View
          style={{
            ...wrap,
            width: content,
            alignSelf: "center",
            justifyContent: "space-between",
            marginTop: 40,
          }}
        >
          <T size={12} color={dim} style={{ flexShrink: 1 }}>
            {titles.source}
            {p.sample ? ". You’re using the demo profile." : ""}
            {url
              ? ". This product uses the TMDB API but is not endorsed or certified by TMDB."
              : ""}
          </T>
          <Button
            text={"Watching from " + (countries[p.country] ?? p.country)}
            small
            plain
            style={{ marginHorizontal: -15 }}
            on={() => router.push("/preferences")}
          />
        </View>
      </EdgeScrollView>
      {act.toast}
      {open && (
        <Sheet title="Reminders" close={() => show(false)}>
          <View style={{ gap: 18, paddingTop: 10 }}>
            <Inbox
              empty={!planned.length && !followed.length}
              restoring={restoring && (p.following.length > 0 || Object.keys(p.plans).length > 0)}
            />
            {planned.map((t) => (
              <TitleRow key={t.id} t={t} detail={stamp(p.plans[t.id])} still on={() => visit(t)} />
            ))}
            {followed.map(({ t, name, date }) => (
              <TitleRow
                key={t.id + date}
                t={t}
                detail={name + ", " + dateLabel(date)}
                still
                on={() => visit(t)}
              />
            ))}
            {tab !== "Mine" && (
              <Button
                text="Open your plan"
                on={() => {
                  show(false);
                  router.navigate("/mine");
                }}
              />
            )}
            {Platform.OS === "web" && planned.length > 0 && (
              <T size={13} color={dim}>
                Browser reminders arrive only while SeenIt is open.
              </T>
            )}
          </View>
        </Sheet>
      )}
    </View>
  );
}
