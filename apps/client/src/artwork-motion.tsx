import {
  createContext,
  useContext,
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  type ReactNode,
  type RefObject,
} from "react";
import {
  AccessibilityInfo,
  Dimensions,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { useNavigation } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Image } from "expo-image";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  useReducedMotion,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { bannerPosition, ink } from "./ui";
import { artworkFrame, visibleFrame, type Frame } from "./artwork-frame";

const liftDuration = 85;
type Element = React.ComponentRef<typeof View>;
type Card = {
  id: string;
  node: RefObject<Element | null>;
  uri: string;
  radius: number;
  frame: Frame;
};
type Hero = { frame: Frame; uri: string; radius: number };
type Motion = { card: Card; hero?: Hero; closing?: boolean };
const MotionContext = createContext<{
  active: RefObject<Card | null>;
  play: (motion: Motion) => void;
} | null>(null);

// The overlay lives outside the navigator so both push and pop can use the original
// image while Expo Router detaches one screen and lays out the other.
export function ArtworkTransitions({ children }: { children: ReactNode }) {
  const [motion, setMotion] = useState<Motion>();
  const [reduced, setReduced] = useState(useReducedMotion());
  const active = useRef<Card | null>(null);
  const [controller] = useState(() => ({ active, play: setMotion }));
  const clear = useCallback(() => {
    active.current = null;
    setMotion(undefined);
  }, []);
  useEffect(() => {
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", (reduce) => {
      setReduced(reduce);
      if (reduce) clear();
    });
    return () => listener.remove();
  }, [clear]);
  useEffect(() => {
    if (!motion) return;
    // Navigation can be interrupted before the destination has a layout.
    const timer = setTimeout(clear, 1200);
    return () => clearTimeout(timer);
  }, [motion, clear]);
  return (
    <MotionContext.Provider value={reduced ? null : controller}>
      {children}
      {motion && !reduced && (
        <MovingArtwork key={motion.closing ? "back" : "open"} motion={motion} done={clear} />
      )}
    </MotionContext.Provider>
  );
}

function MovingArtwork({ motion, done }: { motion: Motion; done: () => void }) {
  const { card, hero, closing } = motion;
  const lift = useSharedValue(closing ? 1 : 0);
  const progress = useSharedValue(0);
  useLayoutEffect(() => {
    if (!closing) lift.value = withTiming(1, { duration: liftDuration });
  }, [closing, lift]);
  const ready = !!hero;
  useEffect(() => {
    if (!ready) return;
    progress.value = withTiming(
      1,
      {
        duration: closing ? 325 : 365,
        easing: Easing.linear,
      },
      (finished) => {
        if (finished) scheduleOnRN(done);
      },
    );
  }, [ready, closing, progress, done]);
  const from = card.frame,
    to = hero?.frame ?? from,
    radius = card.radius,
    targetRadius = hero?.radius ?? 0;
  const frame = useAnimatedStyle(() => ({
    ...artworkFrame(from, to, radius, progress.value, !!closing, targetRadius),
    transform: [{ scale: closing ? 1 : 1 + 0.045 * lift.value * (1 - progress.value) ** 3 }],
    opacity: closing ? Math.min(1, (1 - progress.value) * 6) : 1,
  }));
  const fade = useAnimatedStyle(() => ({
    opacity: closing ? 1 : lift.value * Math.min(1, (1 - progress.value) * 2.35),
  }));
  const shade = useAnimatedStyle(() => ({
    opacity: closing ? Math.min(1, (1 - progress.value) * 1.75) : 1,
  }));
  const blend = useAnimatedStyle(() => ({
    opacity: Math.max(
      0,
      Math.min(1, ((closing ? 1 - progress.value : progress.value) - 0.12) * 2.5),
    ),
  }));
  return (
    <Animated.View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, fade]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: ink }, shade]} />
      <Animated.View style={[{ position: "absolute", overflow: "hidden" }, frame]}>
        <Image
          source={card.uri}
          contentPosition={targetRadius ? { top: "24%" } : "center"}
          contentFit="cover"
          loading="eager"
          style={StyleSheet.absoluteFill}
        />
        {hero && (hero.uri !== card.uri || (!targetRadius && to.width > to.height * 1.8)) && (
          <Animated.View style={[StyleSheet.absoluteFill, blend]}>
            <Image
              source={hero.uri}
              contentPosition={targetRadius ? { top: "24%" } : bannerPosition}
              contentFit="cover"
              loading="eager"
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        )}
      </Animated.View>
    </Animated.View>
  );
}

export function ArtworkLink({
  id,
  radius,
  uri,
  onPress,
  children,
}: {
  id: string;
  radius: number;
  uri?: string;
  onPress: () => void;
  children: (node: RefObject<Element | null>, press: () => void) => ReactNode;
}) {
  const node = useRef<Element>(null);
  const navigation = useNavigation();
  const controller = useContext(MotionContext);
  function press() {
    if (!controller || !uri || !node.current) return onPress();
    if (controller.active.current) return;
    const frame = visibleFrame(node.current.getBoundingClientRect(), Dimensions.get("window"));
    if (!frame) return onPress();
    const card = { id, node, uri, radius, frame };
    controller.active.current = card;
    controller.play({ card });
    // Fade the source screen before the navigator detaches it. Never wait on network images.
    setTimeout(() => {
      if (node.current && navigation.isFocused()) onPress();
    }, liftDuration);
  }
  return children(node, press);
}

export function useArtworkTarget(id: string, uri: string, radius = 0) {
  const target = useRef<Element>(null);
  const controller = useContext(MotionContext);
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const card = useRef<Card | null>(null);
  const hero = useRef<Frame | null>(null);
  const scrollY = useRef(0);
  useLayoutEffect(() => {
    const pending = controller?.active.current;
    if (pending?.id === id) card.current = pending;
  }, [controller, id]);
  function layout(event: LayoutChangeEvent) {
    const { x, y, width, height } = event.nativeEvent.layout;
    const rect = target.current?.getBoundingClientRect();
    const frame = rect
      ? { x: rect.x, y: rect.y + scrollY.current, width: rect.width, height: rect.height }
      : { x: x + insets.left, y: y + insets.top, width, height };
    hero.current = frame;
    const source = card.current;
    if (source && controller?.active.current === source) {
      controller.play({ card: source, hero: { frame, uri: uri || source.uri, radius } });
    }
  }
  useEffect(() => {
    const unsubscribe = navigation.addListener("removed", () => {
      const source = card.current;
      const frame = hero.current;
      if (!controller || !source?.node.current || !frame || Math.abs(scrollY.current) > 72) return;
      // Remeasure after pop. Ranking, queue and progress changes can move or remove the card.
      const destination = visibleFrame(
        source.node.current.getBoundingClientRect(),
        Dimensions.get("window"),
      );
      if (!destination) return;
      controller.active.current = source;
      controller.play({
        card: { ...source, frame: destination },
        hero: { frame: { ...frame, y: frame.y - scrollY.current }, uri: uri || source.uri, radius },
        closing: true,
      });
    });
    // Expo Router emits "removed" immediately after effect cleanup.
    return () => queueMicrotask(unsubscribe);
  }, [controller, navigation, uri, radius]);
  return { layout, scrollY, target };
}
