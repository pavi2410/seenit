import { useRef, useState, type ComponentRef, type ReactNode, type Ref } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewProps,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BlurTargetView, BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { room } from "./tokens";

type Props = ScrollViewProps & {
  ref?: Ref<ComponentRef<typeof ScrollView>>;
  header?: ReactNode;
  headerHeight?: number;
  footer?: ReactNode;
  // Artwork runs under the status bar and header until the page scrolls past it.
  clearArtwork?: boolean;
};

// Keep the controls first in focus order and mount the blur after its Android target.
// Artwork screens supply their own top inset inside the banner.
export function EdgeScrollView({
  ref,
  header,
  headerHeight = 0,
  footer,
  clearArtwork,
  contentContainerStyle,
  style,
  onScroll,
  ...props
}: Props) {
  const insets = useSafeAreaInsets();
  const target = useRef<ComponentRef<typeof View>>(null);
  const [tabHeight, setTabHeight] = useState(60);
  const [past, setPast] = useState(false);
  const top = insets.top + headerHeight;
  const clear = clearArtwork && !(header && past);
  const bottom = insets.bottom + (footer ? tabHeight : 0);

  function backdrop(edge: "top" | "bottom", height: number, controls: boolean) {
    if (!height) return null;
    return (
      <BlurView
        pointerEvents="none"
        style={[styles.overlay, { [edge]: 0, height }]}
        tint="systemUltraThinMaterialDark"
        intensity={controls ? 75 : 40}
        {...(Platform.OS === "android" && {
          blurTarget: target,
          blurMethod: "dimezisBlurViewSdk31Plus" as const,
        })}
      >
        <View style={{ flex: 1, backgroundColor: controls ? room + "7a" : room + "40" }} />
      </BlurView>
    );
  }

  return (
    <View style={styles.page}>
      {header && (
        <View style={[styles.overlay, styles.header, { paddingTop: insets.top, height: top }]}>
          {header}
        </View>
      )}
      <BlurTargetView ref={target} style={{ flex: 1 }}>
        <ScrollView
          {...props}
          ref={ref}
          onScroll={(event) => {
            onScroll?.(event);
            if (clearArtwork && header) setPast(event.nativeEvent.contentOffset.y > 160);
          }}
          scrollEventThrottle={32}
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustsScrollIndicatorInsets={false}
          scrollIndicatorInsets={{ top, bottom }}
          style={[
            style,
            Platform.OS === "web" &&
              ({ scrollPaddingTop: top, scrollPaddingBottom: bottom } as ViewStyle),
          ]}
          contentContainerStyle={[
            contentContainerStyle,
            { paddingTop: header && !clearArtwork ? top : 0, paddingBottom: bottom + 56 },
          ]}
        />
      </BlurTargetView>
      {clear
        ? top > 0 && (
            <LinearGradient
              pointerEvents="none"
              colors={[room + "66", "transparent"]}
              style={[styles.overlay, { top: 0, height: top + 24 }]}
            />
          )
        : backdrop("top", top, !!header)}
      {(!clearArtwork || !!footer) && backdrop("bottom", bottom, !!footer)}
      {footer && (
        <View
          style={[styles.overlay, { bottom: insets.bottom }]}
          onLayout={(e) => setTabHeight(e.nativeEvent.layout.height)}
        >
          {footer}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: room },
  overlay: { position: "absolute", left: 0, right: 0, overflow: "hidden" },
  header: { top: 0, zIndex: 1, justifyContent: "center" },
});
