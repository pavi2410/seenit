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
import { ChevronLeft, ChevronRight, ChevronRight as Arrow } from "lucide-react-native";
import { useRef, useState } from "react";
export const lime = "#d4fb57",
  dim = "#a6a7b1",
  ink = "#0c0d11",
  panel = "#1c1e25";
export const row: ViewStyle = { flexDirection: "row", alignItems: "center", gap: 10 };
export const wrap: ViewStyle = { ...row, flexWrap: "wrap", gap: 8 };
const weights = { medium: 500, bold: 700, heavy: 800 } as const;
type Variant = "body" | "heading" | "title";
function typography(weight: keyof typeof weights, size: number, variant: Variant = "body") {
  if (variant !== "body") {
    return {
      fontFamily: "ManropeVariable",
      fontSize: size,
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
  color = "#f8f8fa",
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
        { ...typography(weight, size, variant), color, lineHeight: Math.ceil(size * 1.38) },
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
  const fg = primary ? ink : active ? lime : plain ? dim : "#f8f8fa";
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
          minHeight: small ? 34 : 44,
          minWidth: small ? 34 : 44,
          paddingHorizontal: text ? (small ? 13 : 18) : 0,
          borderRadius: small ? 18 : 13,
          backgroundColor: primary
            ? lime
            : active
              ? "#303823"
              : hovered
                ? "#363841"
                : plain
                  ? "transparent"
                  : "#282a32",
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
export function Section({
  title,
  children,
  more,
}: {
  title: string;
  children: ReactNode;
  more?: () => void;
}) {
  return (
    <View style={{ gap: 16 }}>
      <View style={row}>
        <T variant="heading" size={21} style={{ flex: 1 }}>
          {title}
        </T>
        {more && (
          <Pressable style={{ ...row, gap: 2 }} onPress={more}>
            <T color={dim} size={13}>
              See all
            </T>
            <Arrow color={dim} size={16} />
          </Pressable>
        )}
      </View>
      {children}
    </View>
  );
}
export function Rail({
  title,
  children,
  step,
  gutter,
}: {
  title: string;
  children: ReactNode;
  step: number;
  gutter: number;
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
        <T variant="heading" size={21} style={{ flex: 1 }}>
          {title}
        </T>
        {max > w + 2 && (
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
        contentContainerStyle={{ gap: 16, paddingHorizontal: gutter }}
      >
        {children}
      </ScrollView>
    </View>
  );
}
export function Input(props: React.ComponentPropsWithRef<typeof TextInput>) {
  return (
    <TextInput
      placeholderTextColor="#9698a5"
      {...props}
      style={[
        {
          borderRadius: 12,
          backgroundColor: panel,
          ...typography("medium", 16),
          color: "white",
          padding: 13,
          minHeight: 48,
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
export function Art({ uri, banner = false }: { uri: string; banner?: boolean }) {
  return (
    <Image
      source={uri}
      contentFit="cover"
      contentPosition={banner ? bannerPosition : "center"}
      transition={160}
      style={StyleSheet.absoluteFill}
    />
  );
}
export const open = (link: string) => {
  if (link.startsWith("https://")) void Linking.openURL(link);
};
