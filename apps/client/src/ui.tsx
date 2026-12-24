import {
  Text,
  View,
  Pressable,
  TextInput,
  StyleSheet,
  ScrollView,
  Linking,
  type TextProps,
  type ViewStyle,
} from "react-native";
import { Image } from "expo-image";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react-native";
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useRef, useState } from "react";
import { aisle, bulb, dim, room, screen, seat } from "./tokens";
export const row: ViewStyle = { flexDirection: "row", alignItems: "center", gap: 10 };
export const wrap: ViewStyle = { ...row, flexWrap: "wrap", gap: 8 };
const weights = { medium: 500, bold: 700, heavy: 800 } as const;
type Variant = "body" | "heading" | "title";
function typography(weight: keyof typeof weights, size: number, variant: Variant = "body") {
  if (variant !== "body") {
    return {
      fontFamily: "ManropeVariable",
      fontSize: size,
      letterSpacing: size >= 28 ? size * -0.028 : size * -0.012,
      fontVariationSettings: `'wght' ${weights[weight]}`,
    };
  }
  // Allo's Friendly cut is ROND 50. Its optical-size axis covers 9–32.
  const optical = Math.min(32, Math.max(9, size));
  return {
    fontFamily: "AlloVariable",
    fontSize: size,
    fontVariationSettings: `'wght' ${weights[weight]}, 'ROND' 50, 'opsz' ${optical}`,
  };
}
export function T({
  size = 14,
  color = screen,
  variant = "body",
  weight = variant === "title" ? "heavy" : variant === "heading" ? "bold" : "medium",
  style,
  ...props
}: TextProps & {
  size?: number;
  color?: string;
  weight?: keyof typeof weights;
  variant?: Variant;
}) {
  return (
    <Text
      accessibilityRole={variant === "heading" ? "header" : undefined}
      {...props}
      style={[
        {
          ...typography(weight, size, variant),
          color,
          lineHeight: Math.ceil(size * (variant !== "body" && size >= 28 ? 1.2 : 1.38)),
        },
        style,
      ]}
    />
  );
}
export function Button({
  icon: I,
  text,
  on,
  primary = false,
  active = false,
  plain = false,
  small = false,
  name,
  style,
}: {
  icon?: LucideIcon;
  text?: string;
  on: () => void;
  primary?: boolean;
  active?: boolean;
  plain?: boolean;
  small?: boolean;
  name?: string;
  style?: ViewStyle;
}) {
  const fg = primary || active ? room : screen;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name || text}
      onPress={on}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        {
          ...row,
          gap: 7,
          justifyContent: "center",
          minHeight: small ? 38 : 48,
          minWidth: small ? 38 : 48,
          paddingHorizontal: text ? (small ? 15 : 20) : 0,
          borderRadius: 24,
          backgroundColor: primary
            ? bulb
            : active
              ? screen
              : hovered
                ? "#683b4f"
                : plain
                  ? "transparent"
                  : aisle,
          opacity: pressed ? 0.6 : 1,
        },
        style,
      ]}
    >
      {I && <I size={small ? 16 : 20} color={fg} strokeWidth={2} />}
      {text && (
        <T
          weight="bold"
          color={fg}
          size={small ? 13 : 14}
          style={{ flexShrink: 1, textAlign: "center" }}
        >
          {text}
        </T>
      )}
    </Pressable>
  );
}
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 16 }}>
      <T variant="heading" size={20}>
        {title}
      </T>
      {children}
    </View>
  );
}
export function Rail({
  title,
  children,
  step,
  gutter,
  gap = 14,
}: {
  title: string;
  children: ReactNode;
  step: number;
  gutter: number;
  gap?: number;
}) {
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [pos, set] = useState(0);
  const [max, end] = useState(0);
  const [w, width] = useState(0);
  const move = (dir: number) =>
    ref.current?.scrollTo({ x: Math.max(0, Math.min(max - w, pos + dir * step)), animated: true });
  return (
    <View style={{ gap: 14 }}>
      <View style={{ ...row, gap: 6 }}>
        <T variant="heading" size={20} style={{ flex: 1 }}>
          {title}
        </T>
        {w >= 760 && max > w + 2 && (
          <>
            <Button
              small
              name={"Previous " + title}
              icon={ChevronLeft}
              on={() => move(-1)}
              style={{ opacity: pos < 2 ? 0.45 : 1 }}
            />
            <Button
              small
              name={"Next " + title}
              icon={ChevronRight}
              on={() => move(1)}
              style={{ opacity: pos >= max - w - 2 ? 0.45 : 1 }}
            />
          </>
        )}
      </View>
      <ScrollView
        horizontal
        ref={ref}
        showsHorizontalScrollIndicator={false}
        onLayout={(e) => width(e.nativeEvent.layout.width)}
        onContentSizeChange={(v) => end(v)}
        onScroll={(e) => set(e.nativeEvent.contentOffset.x)}
        scrollEventThrottle={60}
        style={{ marginHorizontal: -gutter }}
        contentContainerStyle={{ gap, paddingHorizontal: gutter }}
      >
        {children}
      </ScrollView>
    </View>
  );
}
export function Input(props: React.ComponentPropsWithRef<typeof TextInput>) {
  return (
    <TextInput
      placeholderTextColor={dim}
      {...props}
      style={[
        {
          borderRadius: 24,
          backgroundColor: seat,
          ...typography("medium", 16),
          color: screen,
          paddingHorizontal: 20,
          paddingVertical: 12,
          minHeight: 50,
        },
        props.style,
      ]}
    />
  );
}
export function Chips({
  values,
  chosen,
  on,
}: {
  values: string[];
  chosen: string[];
  on: (value: string) => void;
}) {
  return (
    <View style={wrap}>
      {values.map((v) => (
        <Button key={v} small text={v} on={() => on(v)} active={chosen.includes(v)} />
      ))}
    </View>
  );
}
// Wide title crops keep a little more of the top of the original artwork.
export const bannerPosition = { top: "32%", left: "50%" } as const;
export function Art({
  uri,
  fallback,
  banner = false,
}: {
  uri: string;
  fallback?: string;
  banner?: boolean;
}) {
  // Providers list some backdrops they do not have. Show the poster instead of a blank.
  const [failed, fail] = useState<string>();
  return (
    <Image
      source={failed === uri && fallback ? fallback : uri}
      onError={() => fail(uri)}
      contentFit="cover"
      contentPosition={banner ? bannerPosition : "center"}
      transition={160}
      style={StyleSheet.absoluteFill}
    />
  );
}
// One segment per episode while they stay legible, then a single bar.
export function Progress({
  total,
  seen,
  color = bulb,
  label,
}: {
  total: number;
  seen: number;
  color?: string;
  label: string;
}) {
  const segments = total <= 26 ? total : 1;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: total, now: seen }}
      style={{ flexDirection: "row", gap: 3 }}
    >
      {Array.from({ length: segments }, (_, i) => (
        <View
          key={i}
          style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: screen + "40" }}
        >
          <View
            style={{
              height: 4,
              borderRadius: 2,
              backgroundColor: color,
              width:
                segments > 1 ? (i < seen ? "100%" : 0) : `${(100 * seen) / Math.max(1, total)}%`,
            }}
          />
        </View>
      ))}
    </View>
  );
}
export const open = (link: string) => {
  if (link.startsWith("https://")) void Linking.openURL(link);
};
