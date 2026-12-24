import { View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Block, Loading, Paragraph } from "./loading";
import { row } from "./ui";
import { room, seat, aisle } from "./tokens";

export function bannerHeight(width: number, height: number) {
  return Math.round(Math.max(288, Math.min(420, height * 0.5, width * 0.74)));
}

export function LoadingCast() {
  return (
    <Loading label="Loading cast" style={{ gap: 18 }}>
      <Block width={62} height={20} />
      <View style={{ ...row, gap: 12 }}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ flex: 1, alignItems: "center", gap: 12, maxWidth: 120 }}>
            <View
              style={{
                width: "82%",
                aspectRatio: 1,
                borderRadius: 50,
                backgroundColor: aisle,
              }}
            />
            <Block width="80%" />
          </View>
        ))}
      </View>
    </Loading>
  );
}

export function LoadingEpisodes({
  count = 3,
  header = false,
}: {
  count?: number;
  header?: boolean;
}) {
  return (
    <Loading label="Loading episodes">
      {header && (
        <View style={{ gap: 14, paddingVertical: 12 }}>
          <View style={{ ...row, justifyContent: "space-between" }}>
            <Block width={108} height={20} />
            <Block width={126} height={30} radius={10} />
          </View>
          <Block width="42%" />
          <Block height={4} />
        </View>
      )}
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ ...row, gap: 12, paddingVertical: 16 }}>
          <View
            style={{
              width: "32%",
              maxWidth: 182,
              aspectRatio: 16 / 9,
              borderRadius: 5,
              backgroundColor: aisle,
            }}
          />
          <View style={{ flex: 1, gap: 10 }}>
            <Block width={i % 2 ? "68%" : "84%"} height={14} />
            <Block width="50%" height={10} />
          </View>
        </View>
      ))}
    </Loading>
  );
}

export function LoadingTitle({ gutter, series }: { gutter: number; series: boolean }) {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const wide = width >= 840;
  return (
    <>
      <View>
        <LinearGradient
          colors={[seat, seat, room]}
          style={{
            height: bannerHeight(width, height) + top,
            justifyContent: "flex-end",
            marginHorizontal: -gutter,
            paddingHorizontal: gutter,
          }}
        >
          <Loading label="Loading title" style={{ gap: 14, paddingBottom: 4 }}>
            <Block width={128} height={11} />
            <Block width={wide ? "48%" : "82%"} height={wide ? 42 : 30} radius={9} />
            <Block width={wide ? "34%" : "62%"} />
          </Loading>
        </LinearGradient>
        <Loading
          label="Loading watch options"
          style={{
            flexDirection: wide ? "row" : "column",
            gap: wide ? 32 : 8,
            paddingTop: wide ? 24 : 20,
            paddingBottom: wide ? 24 : 12,
          }}
        >
          <Block width={wide ? "44%" : "100%"} height={52} radius={26} />
          <View
            style={{
              ...row,
              justifyContent: "space-around",
              height: 56,
              ...(wide ? { flex: 1 } : {}),
            }}
          >
            {[0, 1, 2, 3].map((i) => (
              <Block key={i} width={40} height={32} radius={12} />
            ))}
          </View>
        </Loading>
      </View>
      <View style={{ flexDirection: wide ? "row" : "column", gap: wide ? 48 : 24 }}>
        {series && (
          <View style={wide ? { flex: 1.35 } : undefined}>
            <LoadingEpisodes header />
          </View>
        )}
        <View style={wide ? { flex: series ? 1 : 1.35 } : undefined}>
          <Paragraph label="Loading synopsis" />
        </View>
        {!series && (
          <View style={wide ? { flex: 1 } : undefined}>
            <LoadingCast />
          </View>
        )}
      </View>
    </>
  );
}
