import { useTitleArtwork } from "../../artwork-motion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { ScrollView, View, useWindowDimensions, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft } from "lucide-react-native";
import type { Title, Offer } from "@seenit/core";
import { useActions, useHealth } from "../../actions";
import { catalog, api, useLibrary } from "../../data";
import { lookup, imdb } from "../../cinemeta";
import { Details } from "../../details";
import { T, ink, lime, Button } from "../../ui";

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
  const artwork = useTitleArtwork(id, t?.image || t?.poster || "");

  const { width } = useWindowDimensions();
  const gutter = Math.max(18, (width - 980) / 2);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ink }}>
      <ScrollView
        key={id}
        onScroll={(e) => {
          artwork.scrollY.current = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={32}
        contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: 60, gap: 22 }}
      >
        {t ? (
          <Details
            key={id}
            initial={t}
            onArtworkLayout={artwork.layout}
            connected={connected}
            planImmediately={plan === "1"}
            act={act}
            actor={(person) => router.push({ pathname: "/discover", params: { person } })}
            offer={title.data?.offer}
            close={back}
            gutter={gutter}
            loading={title.isFetching}
          />
        ) : (
          <View style={{ paddingTop: 120, gap: 20, alignItems: "center" }}>
            <Button
              icon={ArrowLeft}
              name="Back"
              on={back}
              style={{ position: "absolute", top: 14, left: 0, borderRadius: 24 }}
            />
            {title.isFetching || health.isFetching ? (
              <ActivityIndicator color={lime} />
            ) : (
              <>
                <T variant="heading" size={23}>
                  Couldn’t load this title
                </T>
                {(external || connected) && (
                  <Button text="Try again" on={() => void title.refetch()} />
                )}
                <Button text="Search Discover" on={() => router.replace("/discover")} />
              </>
            )}
          </View>
        )}
        {t && title.isError && (
          <Button text="Details unavailable · Retry" on={() => void title.refetch()} />
        )}
      </ScrollView>
      {act.toast}
    </SafeAreaView>
  );
}
