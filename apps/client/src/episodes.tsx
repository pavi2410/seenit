import { useState } from "react";
import { Pressable, View, StyleSheet, useWindowDimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  LockKeyhole,
  RotateCcw,
} from "lucide-react-native";
import { localDay, type Episode, type Title } from "@seenit/core";
import { dateLabel, time } from "./data";
import { LoadingEpisodes } from "./title-loading";
import { seasonGuide } from "./seasons";
import { Item, Sheet, line } from "./title-controls";
import { T, Button, row, dim, ink } from "./ui";

function name(ep: Episode) {
  const title = ep.name?.trim();
  return !title || /^episode\s*#?\s*\d+(\.\d+)?$/i.test(title)
    ? "Episode " + ep.e
    : ep.e + ". " + title;
}
function info(ep: Episode) {
  return [
    ep.minutes && time(ep.minutes),
    ep.date ? dateLabel(ep.date) : "Date pending",
    ep.rating && "★ " + ep.rating.toFixed(1),
  ]
    .filter(Boolean)
    .join("   ·   ");
}

function Still({
  ep,
  accent,
  hidden = false,
  badge,
  large = false,
}: {
  ep: Episode;
  accent: string;
  hidden?: boolean;
  badge?: string;
  large?: boolean;
}) {
  const [failed, fail] = useState(false);
  return (
    <View
      style={{
        width: large ? "100%" : "32%",
        maxWidth: large ? undefined : 182,
        aspectRatio: 16 / 9,
        backgroundColor: "#242630",
        borderRadius: large ? 15 : 10,
        overflow: "hidden",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      {ep.still && !failed ? (
        <Image
          source={ep.still}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
          transition={150}
          blurRadius={hidden ? 22 : 0}
          onError={() => fail(true)}
        />
      ) : (
        <>
          <LinearGradient
            colors={[accent + "40", "#151820"]}
            style={StyleSheet.absoluteFill}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          />
          <T variant="title" size={large ? 44 : 24} color={accent + "99"}>
            {String(ep.e).padStart(2, "0")}
          </T>
        </>
      )}
      {hidden && (
        <View
          style={{
            ...StyleSheet.absoluteFill,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: "#05061055",
          }}
        >
          <EyeOff color="#fffd" size={17} />
        </View>
      )}
      {!!badge && (
        <View
          style={{
            position: "absolute",
            bottom: 5,
            left: 5,
            paddingHorizontal: 7,
            paddingVertical: 3,
            borderRadius: 6,
            backgroundColor: badge === "Up next" ? accent : "#090a0fda",
          }}
        >
          <T color={badge === "Up next" ? ink : "#fff"} size={10} weight="heavy">
            {badge}
          </T>
        </View>
      )}
    </View>
  );
}

const pageSize = 8;
export function Episodes({
  t,
  current,
  season,
  pick,
  record,
  accent,
  loading,
}: {
  loading: boolean;
  t: Title;
  current: number;
  season: number;
  pick: (s: number) => void;
  record: (index: number) => void;
  accent: string;
}) {
  const { width } = useWindowDimensions();
  const [panel, open] = useState<"seasons" | number | null>(null);
  const [spoilers, reveal] = useState(false);
  const [peek, revealEpisode] = useState(false);
  const [chosenPage, go] = useState<number>();
  const { counts, rows, label } = seasonGuide(t, current, season);
  const seen = counts.get(season)?.watched ?? 0;
  const today = localDay();
  const pages = Math.ceil(rows.length / pageSize);
  const page = Math.max(0, Math.min(pages - 1, chosenPage ?? Math.floor(seen / pageSize)));
  const visible = rows.slice(page * pageSize, (page + 1) * pageSize);
  const waiting = loading && !visible.some(({ ep }) => ep.name || ep.still || ep.overview);
  const selected = typeof panel === "number" ? t.episodes[panel] : undefined;
  const close = () => {
    open(null);
    revealEpisode(false);
  };
  const protectedDetails = !spoilers && !peek && typeof panel === "number" && panel > current;
  return (
    <View>
      <View style={{ ...row, justifyContent: "space-between", flexWrap: "wrap", minHeight: 44 }}>
        <T variant="heading" size={21}>
          Episodes
        </T>
        {counts.size > 1 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={"Choose season, " + label(season)}
            onPress={() => open("seasons")}
            style={({ pressed }) => ({
              ...row,
              gap: 6,
              minHeight: 44,
              paddingHorizontal: 12,
              borderRadius: 13,
              backgroundColor: pressed ? "#373942" : "#202129",
            })}
          >
            <T weight="bold">{label(season)}</T>
            <ChevronDown size={16} color={accent} />
          </Pressable>
        ) : (
          <T color={dim} weight="bold">
            {label(season)}
          </T>
        )}
      </View>
      <View style={{ ...row, justifyContent: "space-between", minHeight: 40 }}>
        <T size={13} color={dim}>
          {seen} of {rows.length} watched
        </T>
        {rows.some((r) => r.index > current) && (
          <Pressable
            accessibilityRole="button"
            onPress={() => reveal(!spoilers)}
            style={{ ...row, gap: 6, minHeight: 40 }}
          >
            {spoilers ? <Eye color={dim} size={15} /> : <EyeOff color={dim} size={15} />}
            <T size={12} color={dim}>
              {spoilers ? "Hide spoilers" : "Show spoilers"}
            </T>
          </Pressable>
        )}
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={"Season " + season + " watched"}
        accessibilityValue={{ min: 0, max: rows.length, now: seen }}
        style={{
          height: 4,
          backgroundColor: "#ffffff1a",
          borderRadius: 4,
          overflow: "hidden",
          marginBottom: 4,
        }}
      >
        <View
          style={{
            height: 4,
            backgroundColor: accent,
            width: `${(100 * seen) / Math.max(1, rows.length)}%`,
          }}
        />
      </View>
      {waiting && <LoadingEpisodes count={visible.length} />}
      {!waiting &&
        visible.map(({ ep, index }) => {
          const watched = index < current;
          const future = !ep.date || ep.date > today;
          const hidden = !spoilers && index > current;
          const next = index === current && !future;
          const title = hidden ? "Episode " + ep.e : name(ep);
          return (
            <Pressable
              key={ep.e}
              accessibilityRole="button"
              accessibilityLabel={title + (next ? ", up next" : watched ? ", watched" : "")}
              onPress={() => open(index)}
              style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
                ...row,
                gap: width < 380 ? 8 : 12,
                paddingVertical: 16,
                borderBottomWidth: 1,
                borderColor: line,
                backgroundColor: pressed || hovered ? "#ffffff0b" : "transparent",
              })}
            >
              <Still
                ep={ep}
                accent={accent}
                hidden={hidden}
                badge={next ? "Up next" : watched ? "Watched" : undefined}
              />
              <View style={{ flex: 1, gap: 4 }}>
                <T variant="title" size={15} numberOfLines={2}>
                  {title}
                </T>
                <T size={12} color={dim} numberOfLines={2}>
                  {future && ep.date ? "Airs " + dateLabel(ep.date) : info(ep)}
                </T>
                {!hidden && ep.overview && (
                  <T size={13} numberOfLines={2} color="#c4c5ce">
                    {ep.overview}
                  </T>
                )}
              </View>
              {future ? (
                <LockKeyhole size={15} color={dim} />
              ) : (
                <ChevronRight size={17} color={dim} />
              )}
            </Pressable>
          );
        })}
      {pages > 1 && (
        <View style={{ ...row, justifyContent: "space-between", paddingTop: 12 }}>
          <T color={dim} size={13}>
            Episodes {rows[page * pageSize]?.ep.e}–
            {rows[Math.min(rows.length, (page + 1) * pageSize) - 1]?.ep.e}
          </T>
          <View style={row}>
            {page > 0 && <Button plain small text="Previous" on={() => go(page - 1)} />}
            {page < pages - 1 && (
              <Button small text="Next" icon={ChevronRight} on={() => go(page + 1)} />
            )}
          </View>
        </View>
      )}
      {panel === "seasons" && (
        <Sheet title="Seasons" subtitle={t.name} close={close}>
          {[...counts].map(([s, stats]) => (
            <Item
              key={s}
              title={label(s)}
              detail={stats.watched + " of " + stats.total + " watched"}
              checked={s === season}
              accent={s === season ? accent : undefined}
              on={() => {
                close();
                go(undefined);
                pick(s);
              }}
            />
          ))}
        </Sheet>
      )}
      {selected && typeof panel === "number" && (
        <Sheet
          title={"Season " + selected.s + " · Episode " + selected.e}
          subtitle={t.name}
          close={close}
        >
          <View style={{ gap: 14, paddingTop: 12 }}>
            {protectedDetails ? (
              <Item
                title="Reveal episode details"
                icon={Eye}
                accent={accent}
                on={() => revealEpisode(true)}
              />
            ) : (
              <>
                {selected.still && <Still large ep={selected} accent={accent} />}
                {name(selected) !== "Episode " + selected.e && (
                  <T variant="heading" size={20}>
                    {selected.name}
                  </T>
                )}
              </>
            )}
            <T color={dim}>{info(selected)}</T>
            {!protectedDetails && !!selected.overview && (
              <T size={15} style={{ lineHeight: 23 }}>
                {selected.overview}
              </T>
            )}
            {panel < current ? (
              <>
                <T color={dim}>
                  {panel === current - 1
                    ? "You’ve watched this episode."
                    : "This will also mark the episodes after it unwatched."}
                </T>
                <Button
                  icon={RotateCcw}
                  text={panel === current - 1 ? "Mark unwatched" : "Mark unwatched from here"}
                  on={() => {
                    close();
                    go(undefined);
                    record(panel);
                  }}
                />
              </>
            ) : selected.date && selected.date <= today ? (
              <>
                {panel > current && <T color={dim}>Earlier episodes will count as watched too.</T>}
                <Button
                  primary
                  icon={Check}
                  text={
                    panel === current
                      ? "Mark episode watched"
                      : "Mark through S" + selected.s + " E" + selected.e + " watched"
                  }
                  style={{ minHeight: 50, backgroundColor: accent }}
                  on={() => {
                    close();
                    go(undefined);
                    record(panel + 1);
                  }}
                />
              </>
            ) : (
              <T color={dim}>Tracking opens when this episode airs.</T>
            )}
          </View>
        </Sheet>
      )}
    </View>
  );
}
