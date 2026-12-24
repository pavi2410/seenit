import { useEffect, type ReactNode } from "react";
import { View, type DimensionValue, type ViewStyle } from "react-native";
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { row } from "./ui";
import { aisle } from "./tokens";

// Animate a whole section together. Individual shapes are decorative.
export function Loading({
  label,
  children,
  style,
}: {
  label: string;
  children: ReactNode;
  style?: ViewStyle;
}) {
  const reduced = useReducedMotion();
  const opacity = useSharedValue(0.82);
  useEffect(() => {
    if (reduced) return;
    opacity.value = withRepeat(withTiming(0.48, { duration: 920 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [opacity, reduced]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      pointerEvents="none"
      style={[style, pulse]}
    >
      {children}
    </Animated.View>
  );
}

export function Block({
  width = "100%",
  height = 12,
  radius = 6,
}: {
  width?: DimensionValue;
  height?: number;
  radius?: number;
}) {
  return <View style={{ width, height, borderRadius: radius, backgroundColor: aisle }} />;
}

export function Paragraph({ label }: { label: string }) {
  return (
    <Loading label={label} style={{ gap: 11, paddingVertical: 5 }}>
      <Block />
      <Block width="94%" />
      <Block width="70%" />
    </Loading>
  );
}

export function PosterGrid({
  width,
  cols,
  gap = 16,
  rows = 1,
  label,
}: {
  width: number;
  cols: number;
  gap?: number;
  rows?: number;
  label: string;
}) {
  return (
    <Loading
      label={label}
      style={{ flexDirection: "row", flexWrap: "wrap", columnGap: gap, rowGap: 26 }}
    >
      {Array.from({ length: cols * rows }, (_, i) => (
        <View key={i} style={{ width, gap: 12 }}>
          <Block height={width * 1.5} radius={5} />
          <Block width={i % 2 ? "68%" : "86%"} height={14} />
          <Block width="48%" height={10} />
        </View>
      ))}
    </Loading>
  );
}

export function ListRow({ label }: { label: string }) {
  return (
    <Loading label={label} style={{ ...row, paddingBottom: 13 }}>
      <Block width={52} height={78} radius={5} />
      <View style={{ flex: 1, gap: 10 }}>
        <Block width="56%" height={14} />
        <Block width="32%" height={10} />
      </View>
    </Loading>
  );
}
