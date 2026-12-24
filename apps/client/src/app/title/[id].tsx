import { useArtworkTarget } from "../../artwork-motion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EdgeScrollView } from "../../edge-scroll";
import { ArrowLeft } from "lucide-react-native";
import type { Title, Offer } from "@seenit/core";
import { useActions, useHealth } from "../../actions";
import { catalog, api, useLibrary } from "../../data";
import { lookup, imdb } from "../../cinemeta";
import { Details } from "../../details";
import { LoadingTitle } from "../../title-loading";
import { T, Button } from "../../ui";
import { room, scrim } from "../../tokens";

export default function TitleRoute() {
  const { id, plan } = useLocalSearchParams<{ id: string; plan?: string }>();
  const { p, extra } = useLibrary();
  const act = useActions();
  const cache = useQueryClient();
  const health = useHealth();
  const connected = !!health.data?.catalog;
  const initial =
    extra.find((t) => t.id === id) ??
    cache.getQueryData<Title>(["preview", id]) ??
    catalog.find((t) => t.id === id);
  const external = !!imdb(id);
  const title = useQuery({
    queryKey: ["title", id, connected, p.country],
    enabled: connected || external,
    queryFn: async ({ signal }): Promise<{ title: Title; offer?: Offer }> => {
      if (connected) {
        try {
          return await api<{ title: Title; offer: Offer }>(
            "/title/" + id + "?country=" + p.country,
            { signal },
          );
        } catch (error) {
          if (!external || signal.aborted) throw error;
        }
      }
      return { title: await lookup(id, signal) };
    },
  });
  const back = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const t = title.data?.title ?? initial;
  const loading = title.isLoading || (!external && health.isLoading);
  const artwork = useArtworkTarget(id, t?.image || t?.poster || "");

  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const gutter = Math.max(insets.left, insets.right, width >= 720 ? 32 : 18, (width - 980) / 2);
  return (
    <View style={{ flex: 1, backgroundColor: room }}>
      <EdgeScrollView
        clearArtwork
        key={id}
        onScroll={(e) => {
          artwork.scrollY.current = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={32}
        contentContainerStyle={{
          paddingHorizontal: gutter,
          gap: width >= 840 ? 36 : 28,
        }}
      >
        {t ? (
          <Details
            key={id}
            initial={t}
            onArtworkLayout={artwork.layout}
            connected={connected}
            planImmediately={plan === "1"}
            act={act}
            offer={title.data?.offer}
            close={back}
            gutter={gutter}
            loading={loading}
          />
        ) : loading ? (
          <>
            <LoadingTitle gutter={gutter} series={id.startsWith("tv-")} />
            <Button
              icon={ArrowLeft}
              name="Back"
              on={back}
              style={{
                position: "absolute",
                top: 14 + insets.top,
                left: gutter,
                borderRadius: 24,
                backgroundColor: scrim,
              }}
            />
          </>
        ) : (
          <View style={{ paddingTop: 120 + insets.top, gap: 20, alignItems: "center" }}>
            <Button
              icon={ArrowLeft}
              name="Back"
              on={back}
              style={{ position: "absolute", top: 14 + insets.top, left: 0, borderRadius: 24 }}
            />
            <T variant="heading" size={23}>
              Couldn’t load this title
            </T>
            {(external || connected) && <Button text="Try again" on={() => void title.refetch()} />}
            <Button text="Find a title" on={() => router.replace("/find")} />
          </View>
        )}
        {t && title.isError && (
          <Button text="Details didn’t load. Retry" on={() => void title.refetch()} />
        )}
      </EdgeScrollView>
      {act.toast}
    </View>
  );
}
