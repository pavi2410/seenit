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
import { ink } from "./ui";

type Props = ScrollViewProps & {
  ref?: Ref<ComponentRef<typeof ScrollView>>;
  header?: ReactNode;
  headerHeight?: number;
  footer?: ReactNode;
  clearArtwork?: boolean;
  nativeTabs?: boolean;
};

// Keep the controls first in focus order and mount the blur after its Android target.
// Artwork screens supply their own top inset inside the banner.
export function EdgeScrollView({
  ref,
  header,
  headerHeight = 0,
  footer,
  clearArtwork,
  nativeTabs,
  contentContainerStyle,
  style,
  ...props
}: Props) {
  const insets = useSafeAreaInsets();
  const target = useRef<ComponentRef<typeof View>>(null);
  const [tabHeight, setTabHeight] = useState(60);
  const top = insets.top + headerHeight;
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
        <View style={{ flex: 1, backgroundColor: controls ? "#0c0d117a" : "#0c0d1140" }} />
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
            { paddingTop: header ? top : 0, paddingBottom: bottom + 56 },
          ]}
        />
      </BlurTargetView>
      {clearArtwork
        ? top > 0 && (
            <LinearGradient
              pointerEvents="none"
              colors={["#05060866", "transparent"]}
              style={[styles.overlay, { top: 0, height: top + 24 }]}
            />
          )
        : backdrop("top", top, !!header)}
      {!clearArtwork && !nativeTabs && backdrop("bottom", bottom, !!footer)}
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
  page: { flex: 1, backgroundColor: ink },
  overlay: { position: "absolute", left: 0, right: 0, overflow: "hidden" },
  header: { top: 0, zIndex: 1, justifyContent: "center" },
});
