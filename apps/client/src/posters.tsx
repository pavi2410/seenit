import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { Bookmark, Check, Plus } from "lucide-react-native";
import type { Profile, Title } from "@seenit/core";
import type { Actions } from "./actions";
import { ArtworkLink } from "./artwork-motion";
import { time } from "./data";
import { aisle, dim, scrim, soft } from "./tokens";
import { Art, Button, T, row } from "./ui";

// Printed posters have square corners. Only soften them slightly.
export const corner = 5;

export function Poster({
  t,
  width,
  act,
  p,
  reason,
  detail,
  quickAction = true,
}: {
  t: Title;
  width: number;
  act: Actions;
  p: Profile;
  reason?: string;
  detail?: string;
  quickAction?: boolean;
}) {
  const saved = p.saved.includes(t.id);
  const queued = p.queue.includes(t.id);
  return (
    <View style={{ width }}>
      <ArtworkLink id={t.id} uri={t.poster} radius={corner} onPress={() => act.show(t)}>
        {(node, press) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.name}
            onPress={press}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
              opacity: pressed ? 0.7 : hovered ? 0.88 : 1,
              gap: 3,
            })}
          >
            <View
              ref={node}
              collapsable={false}
              style={{
                aspectRatio: 2 / 3,
                borderRadius: corner,
                overflow: "hidden",
                backgroundColor: aisle,
                marginBottom: 7,
              }}
            >
              <Art uri={t.poster} />
            </View>
            <T variant="title" weight="bold" size={15} numberOfLines={2}>
              {t.name}
            </T>
            <T color={reason ? soft : dim} size={13} numberOfLines={2}>
              {reason ??
                detail ??
                [t.year || "", t.series ? "series" : t.minutes ? time(t.minutes).trim() : "movie"]
                  .filter(Boolean)
                  .join(", ")}
            </T>
          </Pressable>
        )}
      </ArtworkLink>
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
          style={{
            position: "absolute",
            right: 6,
            top: 6,
            ...((reason ? queued : saved) ? {} : { backgroundColor: scrim }),
          }}
        />
      )}
    </View>
  );
}

export function TitleRow({
  t,
  detail,
  on,
  still = false,
  children,
}: {
  t: Title;
  detail: string;
  on: () => void;
  // Rows inside a sheet are dismissed before navigation, so their artwork cannot travel.
  still?: boolean;
  children?: ReactNode;
}) {
  return (
    <View style={{ ...row, gap: 8 }}>
      <ArtworkLink id={t.id} radius={corner} uri={still ? "" : t.poster} onPress={on}>
        {(node, press) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.name + ", " + detail}
            onPress={press}
            style={({ pressed }) => ({ ...row, gap: 14, flex: 1, opacity: pressed ? 0.65 : 1 })}
          >
            <View
              ref={node}
              collapsable={false}
              style={{
                width: 52,
                height: 78,
                borderRadius: corner,
                overflow: "hidden",
                backgroundColor: aisle,
              }}
            >
              <Art uri={t.poster} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <T variant="title" weight="bold" size={16} numberOfLines={2}>
                {t.name}
              </T>
              <T size={14} color={dim}>
                {detail}
              </T>
            </View>
          </Pressable>
        )}
      </ArtworkLink>
      {children}
    </View>
  );
}
