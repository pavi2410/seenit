import { View, Pressable, useWindowDimensions, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import {
  Play,
  Check,
  Plus,
  Star,
  Sparkles,
  Bookmark,
  ChevronLeft,
  ChevronRight,
} from "lucide-react-native";
import { type Title, type Profile, rank, continuing } from "@seenit/core";
import { time, label } from "./data";
import { Art, T, lime, dim, row, Button, Rail } from "./ui";
import { useState } from "react";
export type Actions = {
  show: (t: Title) => void;
  queue: (t: Title) => void;
  save: (t: Title) => void;
  trailer: (t: Title) => void;
};
export function Poster({
  t,
  width,
  act,
  p,
}: {
  t: Title;
  width: number;
  act: Actions;
  p: Profile;
}) {
  const saved = p.saved.includes(t.id);
  return (
    <View style={{ width, gap: 6 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.name}
        onPress={() => act.show(t)}
        style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({
          opacity: hovered ? 0.82 : 1,
          gap: 9,
        })}
      >
        <View
          style={{
            aspectRatio: 2 / 3,
            borderRadius: 13,
            overflow: "hidden",
            backgroundColor: "#202129",
          }}
        >
          <Art uri={t.poster} />
        </View>
        <T weight="bold" numberOfLines={1}>
          {t.name}
        </T>
      </Pressable>
      <T color={dim} size={12}>
        {t.year} · {t.series ? "Series" : time(t.minutes)}
      </T>
      <Button
        name={(saved ? "Unsave " : "Save ") + t.name}
        icon={saved ? Check : Bookmark}
        small
        active={saved}
        on={() => act.save(t)}
        style={{ position: "absolute", right: 8, top: 8, backgroundColor: "#08090bd9" }}
      />
    </View>
  );
}
export function Home({
  items,
  allowed,
  p,
  act,
  width,
}: {
  items: Title[];
  allowed: Title[];
  p: Profile;
  act: Actions;
  width: number;
}) {
  const { height, width: screen } = useWindowDimensions();
  const small = screen < 800;
  const [slide, change] = useState(0);
  const ranked = rank(items, p).filter((x) => allowed.includes(x.t));
  const picks = ranked.slice(0, 5);
  const index = slide % Math.max(1, picks.length);
  const pick = picks[index],
    t = pick?.t;
  const watching = items
    .filter((t) => continuing(t, p))
    .sort((a, b) => p.progress[b.id].at - p.progress[a.id].at);
  const queued = t && p.queue.includes(t.id);
  const card = small ? Math.min(width * 0.76, 305) : (width + 16) / (width >= 1020 ? 4 : 3) - 16;
  const poster = small ? 138 : (width + 16) / Math.max(4, Math.floor(width / 175)) - 16;
  const strip = (heading: string, ts: Title[]) =>
    ts.length > 0 && (
      <Rail title={heading} step={(poster + 16) * 2}>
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
      {t ? (
        <View
          style={{
            borderRadius: small ? 19 : 24,
            overflow: "hidden",
            height: small
              ? Math.max(328, Math.min(420, height - 415))
              : Math.min(450, Math.max(365, width * 0.323)),
            backgroundColor: "#202127",
          }}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityLabel={"Details for " + t.name}
            onPress={() => act.show(t)}
          >
            <Art uri={t.image} />
          </Pressable>
          <LinearGradient
            pointerEvents="none"
            colors={small ? ["#10111500", "#0c0d11f9"] : ["#08090bf5", "#090a0dc9", "#090a0d0a"]}
            locations={small ? [0, 0.89] : [0, 0.3, 0.85]}
            start={{ x: 0, y: 0 }}
            end={small ? { x: 0, y: 1 } : { x: 1, y: 0.1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={["transparent", "#08090c72"]}
            style={StyleSheet.absoluteFill}
          />
          <View
            pointerEvents="box-none"
            style={{
              flex: 1,
              justifyContent: small ? "flex-end" : "center",
              alignItems: "flex-start",
              padding: small ? 16 : 42,
              paddingBottom: small ? 49 : 42,
              gap: small ? 8 : 16,
            }}
          >
            <View style={{ ...row, gap: 7 }}>
              <Sparkles color={lime} size={16} fill={lime} />
              <T color={lime} size={12} weight="heavy" style={{ letterSpacing: 1.7 }}>
                FOR YOU
              </T>
              <T color="#bbb" size={13}>
                {" "}
                •{" "}
              </T>
              <T size={13} color="#ececec">
                {pick.reason}
              </T>
            </View>
            <Pressable onPress={() => act.show(t)}>
              <T
                weight="heavy"
                size={small ? (width < 390 ? 29 : 34) : Math.min(59, width * 0.05)}
                numberOfLines={2}
                style={{ letterSpacing: -1.9, maxWidth: width * 0.82, lineHeight: small ? 40 : 66 }}
              >
                {t.name}
              </T>
            </Pressable>
            <View style={{ ...row, gap: 8 }}>
              {!!t.rating && (
                <>
                  <Star fill="#ffcc4a" color="#ffcc4a" size={15} />
                  <T weight="bold">{t.rating}</T>
                  <T color={dim}>·</T>
                </>
              )}
              <T>
                {t.year} · {t.series ? "Series" : time(t.minutes)} ·{" "}
                {t.genres.slice(0, small ? 1 : 2).join(" / ")}
              </T>
            </View>
            <T
              size={small ? 13 : 15}
              color="#dedee3"
              numberOfLines={small ? 2 : 3}
              style={{ maxWidth: 460, lineHeight: small ? 20 : 23 }}
            >
              {t.overview}
            </T>
            <View style={{ ...row, marginTop: 6 }}>
              <Button
                text={queued ? "In queue" : "Add to queue"}
                primary
                icon={queued ? Check : Plus}
                on={() => act.queue(t)}
              />
              <Button
                text="Trailer"
                icon={Play}
                style={{ backgroundColor: "#ffffff24" }}
                on={() => act.trailer(t)}
              />
            </View>
          </View>
          <View
            style={{
              ...row,
              position: "absolute",
              bottom: small ? 8 : 25,
              right: small ? 20 : 30,
              gap: 8,
            }}
          >
            <Button
              small
              plain={small}
              icon={ChevronLeft}
              name="Previous pick"
              on={() => change((index + picks.length - 1) % picks.length)}
              style={{ backgroundColor: "#0c0c0e88" }}
            />
            {picks.map((x, i) => (
              <Pressable
                key={x.t.id}
                accessibilityLabel={"Show " + x.t.name}
                hitSlop={4}
                onPress={() => change(i)}
                style={{
                  height: 6,
                  width: i === index ? 21 : 6,
                  backgroundColor: i === index ? lime : "#ffffff88",
                  borderRadius: 10,
                }}
              />
            ))}
            <Button
              small
              icon={ChevronRight}
              name="Next pick"
              on={() => change((index + 1) % picks.length)}
              style={{ backgroundColor: "#0c0c0e88" }}
            />
          </View>
        </View>
      ) : (
        <T>No new picks match your services. Try a wider selection in Preferences.</T>
      )}
      {watching.length > 0 && (
        <Rail title="Continue Watching" step={card + 16}>
          {watching.map((x) => {
            const progress = p.progress[x.id],
              pct = progress.minute / Math.max(1, x.minutes);
            return (
              <Pressable
                key={x.id}
                onPress={() => act.show(x)}
                accessibilityLabel={"Continue " + x.name}
                style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({
                  width: card,
                  gap: 8,
                  opacity: hovered ? 0.85 : 1,
                })}
              >
                <View
                  style={{
                    overflow: "hidden",
                    aspectRatio: 1.9,
                    borderRadius: 14,
                    backgroundColor: "#202127",
                  }}
                >
                  <Art uri={x.image} />
                  <LinearGradient
                    pointerEvents="none"
                    colors={["transparent", "#030405ba"]}
                    style={StyleSheet.absoluteFill}
                  />
                  <View
                    style={{
                      position: "absolute",
                      left: 14,
                      bottom: 15,
                      padding: 10,
                      borderRadius: 100,
                      backgroundColor: "#0b0c10a6",
                      borderWidth: 1,
                      borderColor: "#ffffff66",
                    }}
                  >
                    <Play size={15} fill="white" color="white" />
                  </View>
                  <T
                    style={{ position: "absolute", right: 13, bottom: 17 }}
                    size={12}
                    weight="bold"
                  >
                    {x.minutes
                      ? Math.max(0, x.minutes - progress.minute) + "m left"
                      : "In progress"}
                  </T>
                  <View
                    style={{
                      position: "absolute",
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: 4,
                      backgroundColor: "#424247",
                    }}
                  >
                    <View
                      style={{
                        height: 4,
                        width: (Math.min(100, pct * 100) + "%") as `${number}%`,
                        backgroundColor: lime,
                      }}
                    />
                  </View>
                </View>
                <View style={row}>
                  <T weight="bold" numberOfLines={1} style={{ flex: 1 }} size={15}>
                    {x.name}
                  </T>
                  <T color={dim} size={12}>
                    {label(x, progress.index)}
                  </T>
                </View>
              </Pressable>
            );
          })}
        </Rail>
      )}
      {strip(
        "Picked for you",
        ranked.slice(1).map((x) => x.t),
      )}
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
        items
          .filter((t) => t.date > new Date().toISOString().slice(0, 10))
          .sort((a, b) => a.date.localeCompare(b.date)),
      )}
      {strip("In your queue", p.queue.map((id) => items.find((t) => t.id === id)!).filter(Boolean))}
    </>
  );
}
