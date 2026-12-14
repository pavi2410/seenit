import { useState, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Host, Switch } from "@expo/ui";
import { router } from "expo-router";
import {
  ArrowLeft,
  Circle,
  CircleCheck,
  Square,
  SquareCheck,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Globe2,
  Languages,
  Palette,
  Shapes,
  TvMinimal,
  type LucideIcon,
} from "lucide-react-native";
import { fresh } from "@seenit/core";
import { useCatalog, useHealth } from "../actions";
import { Account } from "../account";
import { countries, genres, languages, services, toggle, url, useLibrary } from "../data";
import { cancel } from "../device";
import { Install } from "../install";
import { Button, T, dim, ink, lime, row, wrap } from "../ui";

const subscriptions = "Subscriptions";
const divider = "#ffffff12";
const back = () => (router.canGoBack() ? router.back() : router.replace("/"));

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 12 }}>
      <T variant="heading" size={20}>
        {title}
      </T>
      <View style={{ borderRadius: 18, overflow: "hidden", backgroundColor: "#181a21" }}>
        {children}
      </View>
    </View>
  );
}

function Toggle({
  title,
  value,
  onChange,
}: {
  title: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={title}
      onPress={() => onChange(!value)}
      style={({ pressed }) => ({ ...row, flex: 1, minHeight: 58, opacity: pressed ? 0.7 : 1 })}
    >
      <T size={16} weight="bold" style={{ flex: 1 }}>
        {title}
      </T>
      {Platform.OS === "web" ? (
        <View
          style={{
            width: 40,
            padding: 3,
            borderRadius: 12,
            backgroundColor: value ? lime : "#494c58",
            alignItems: value ? "flex-end" : "flex-start",
          }}
        >
          <View
            style={{
              width: 17,
              height: 17,
              borderRadius: 9,
              backgroundColor: value ? ink : "#f1f2f7",
            }}
          />
        </View>
      ) : (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Host matchContents colorScheme="dark">
            <Switch value={value} onValueChange={onChange} />
          </Host>
        </View>
      )}
    </Pressable>
  );
}

type ChoiceProps = {
  title: string;
  icon: LucideIcon;
  values: string[];
  selected: string[];
  onSelect: (value: string) => void;
  empty?: string;
  multiple?: boolean;
  first?: boolean;
  children?: ReactNode;
};

function Choice({
  title,
  icon: Icon,
  values,
  selected,
  onSelect,
  empty,
  multiple,
  first,
  children,
  expanded,
  toggleOpen,
}: ChoiceProps & {
  expanded: boolean;
  toggleOpen: () => void;
}) {
  const Chevron = expanded ? ChevronUp : ChevronDown;
  const Indicator = multiple ? Square : Circle;
  const Selected = multiple ? SquareCheck : CircleCheck;
  const compact = useWindowDimensions().width < 620;
  const summary =
    selected.length > 2
      ? selected.slice(0, 2).join(", ") + " +" + (selected.length - 2)
      : selected.join(", ") || empty;
  return (
    <View style={{ borderTopWidth: first ? 0 : 1, borderColor: divider }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title + ", " + summary}
        accessibilityState={{ expanded }}
        onPress={toggleOpen}
        style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
          ...row,
          gap: 14,
          minHeight: 60,
          paddingHorizontal: 18,
          paddingVertical: 12,
          backgroundColor: pressed || hovered ? "#ffffff08" : "transparent",
        })}
      >
        <Icon size={20} color={expanded ? lime : dim} />
        <View
          style={{
            flex: 1,
            flexDirection: compact ? "column" : "row",
            gap: compact ? 2 : 14,
            alignItems: compact ? "stretch" : "center",
          }}
        >
          <T size={16} weight="bold">
            {title}
          </T>
          <T
            color={selected.length ? "#d1d3dd" : dim}
            numberOfLines={1}
            style={compact ? undefined : { flex: 1, textAlign: "right" }}
          >
            {summary}
          </T>
        </View>
        <Chevron size={18} color={expanded ? lime : dim} />
      </Pressable>
      {expanded && (
        <View style={{ paddingHorizontal: 14, paddingBottom: 16, gap: 12 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 4 }}>
            {values.map((value) => {
              const checked = selected.includes(value);
              return (
                <View
                  key={value}
                  style={{ width: compact ? "50%" : "33.333%", paddingHorizontal: 2 }}
                >
                  <Pressable
                    accessibilityRole={multiple ? "checkbox" : "radio"}
                    accessibilityLabel={value}
                    accessibilityState={{ checked }}
                    onPress={() => {
                      onSelect(value);
                      if (!multiple) toggleOpen();
                    }}
                    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
                      ...row,
                      gap: 8,
                      minHeight: 44,
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      borderRadius: 11,
                      backgroundColor: checked
                        ? "#d4fb5716"
                        : pressed || hovered
                          ? "#ffffff0c"
                          : "transparent",
                    })}
                  >
                    {checked ? (
                      <Selected size={17} color={lime} />
                    ) : (
                      <Indicator size={17} color="#757986" />
                    )}
                    <T
                      style={{ flex: 1 }}
                      color={checked ? lime : "#e1e2ea"}
                      weight={checked ? "bold" : "medium"}
                    >
                      {value}
                    </T>
                  </Pressable>
                </View>
              );
            })}
          </View>
          {children}
        </View>
      )}
    </View>
  );
}

export default function Preferences() {
  const { p, set } = useLibrary();
  const health = useHealth();
  const connected = !!health.data?.catalog;
  const [open, show] = useState<string>();
  const [confirm, ask] = useState(false);
  const { width } = useWindowDimensions();
  const compact = width < 620;
  const content = Math.min(740, width - (compact ? 32 : 72));
  const catalog = useCatalog(p.country, "", connected && open === subscriptions);
  const platforms = [...new Set([...services, ...(catalog.data?.services ?? []), ...p.services])];

  function choice(props: ChoiceProps) {
    const expanded = open === props.title;
    return (
      <Choice
        {...props}
        expanded={expanded}
        toggleOpen={() => show(expanded ? undefined : props.title)}
      />
    );
  }
  function resetDemo() {
    Object.keys(p.plans).forEach((id) => void cancel(id));
    const { services, country, format, genres, languages, only, immersive } = p;
    set({ ...fresh(), services, country, format, genres, languages, only, immersive });
    back();
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ink }}>
      <View
        style={{ ...row, gap: 16, width: content, alignSelf: "center", height: compact ? 76 : 96 }}
      >
        <Button name="Back" icon={ArrowLeft} on={back} style={{ borderRadius: 24 }} />
        <T variant="title" accessibilityRole="header" size={compact ? 26 : 32} style={{ flex: 1 }}>
          Preferences
        </T>
        {!compact && (
          <T size={13} color={dim}>
            Changes save automatically
          </T>
        )}
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ alignItems: "center", paddingBottom: 56 }}
      >
        <View style={{ width: content, gap: compact ? 24 : 30, paddingTop: 8 }}>
          <Group title="Streaming">
            {choice({
              title: "Watching from",
              icon: Globe2,
              first: true,
              values: Object.values(countries),
              selected: [countries[p.country] ?? p.country],
              onSelect: (value) =>
                set({ country: Object.keys(countries).find((code) => countries[code] === value)! }),
            })}
            {choice({
              title: subscriptions,
              icon: TvMinimal,
              values: platforms,
              multiple: true,
              selected: p.services,
              empty: "None selected",
              onSelect: (value) => set({ services: toggle(p.services, value) }),
              children: connected ? (
                <View
                  style={{ ...row, borderTopWidth: 1, borderColor: divider, paddingHorizontal: 6 }}
                >
                  <Toggle
                    title="My services only"
                    value={p.only}
                    onChange={(only) => set({ only })}
                  />
                </View>
              ) : (
                !health.isLoading && (
                  <T color={dim} size={13} style={{ paddingHorizontal: 6 }}>
                    Subscription filters need a connected streaming catalogue.
                  </T>
                )
              ),
            })}
          </Group>
          <Group title="Recommendations">
            {choice({
              title: "Format",
              icon: Clapperboard,
              first: true,
              values: ["Movies", "Series", "Both"],
              selected: [p.format],
              onSelect: (format) => set({ format }),
            })}
            {choice({
              title: "Genres",
              icon: Shapes,
              values: genres,
              selected: p.genres,
              empty: "All genres",
              multiple: true,
              onSelect: (value) => set({ genres: toggle(p.genres, value) }),
            })}
            {choice({
              title: "Languages",
              icon: Languages,
              values: languages,
              selected: p.languages,
              empty: "All languages",
              multiple: true,
              onSelect: (value) => set({ languages: toggle(p.languages, value) }),
            })}
          </Group>
          <Group title="App">
            <View style={{ ...row, gap: 14, paddingHorizontal: 18 }}>
              <Palette color={dim} size={20} />
              <Toggle
                title="Title themes"
                value={p.immersive}
                onChange={(immersive) => set({ immersive })}
              />
            </View>
            <Install />
          </Group>
          {!!url && <Account />}
          {p.sample && (
            <View style={{ gap: 12 }}>
              <View style={{ ...row, justifyContent: "space-between" }}>
                <T weight="bold" color={dim}>
                  Demo profile
                </T>
                {!confirm && <Button small text="Start fresh" on={() => ask(true)} />}
              </View>
              {confirm && (
                <>
                  <T>
                    This clears your library, watch history, favourite actors and plans on this
                    device. Your preferences stay saved.
                  </T>
                  <View style={wrap}>
                    <Button text="Cancel" on={() => ask(false)} />
                    <Button
                      text="Clear library and plans"
                      style={{ backgroundColor: "#75313c" }}
                      on={resetDemo}
                    />
                  </View>
                </>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
