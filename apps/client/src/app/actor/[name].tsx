import { useState } from "react";
import { Pressable, View, ActivityIndicator, useWindowDimensions, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EdgeScrollView } from "../../edge-scroll";
import { useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { ArrowLeft, Heart, Check, ExternalLink } from "lucide-react-native";
import { complete, type Title, type ActorProfile } from "@seenit/core";
import { Face, PhotoCredits } from "../../cast";
import { actorSummary } from "../../portraits";
import { filmography, mergeCredits, type ActorPreview } from "../../filmography";
import { api, catalog, toggle, url, useLibrary } from "../../data";
import { useArtworkTarget } from "../../artwork-motion";
import { useActions } from "../../actions";
import { useAccent } from "../../theme";
import { Art, Button, T, row, wrap, open } from "../../ui";
import { Paragraph, PosterGrid } from "../../loading";
import { Poster } from "../../posters";
import { room, aisle, soft, dim, scrim } from "../../tokens";

export default function ActorRoute() {
  const { name, personId } = useLocalSearchParams<{ name: string; personId?: string }>();
  const cache = useQueryClient();
  const [preview] = useState(() =>
    cache.getQueryData<ActorPreview>(["actor-preview", name, personId]),
  );
  const { p, set, extra } = useLibrary();
  const act = useActions();
  const [credits, showCredits] = useState(false);
  const [filter, select] = useState("All");
  const [limit, more] = useState(24);
  const [expanded, expand] = useState(false);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const small = width < 720;
  const gutter = Math.max(insets.left, insets.right, small ? 18 : 34, (width - 1080) / 2);
  const content = width - gutter * 2;
  const gap = small ? 12 : 18;
  const cols = Math.max(2, Math.floor((content + gap) / (small ? 124 : 170)));
  const poster = Math.floor((content + gap) / cols) - gap;
  const favourite = p.actors.includes(name);
  const connected = !!url && !!personId && /^\d{1,10}$/.test(personId);
  const tmdb = useQuery({
    queryKey: ["actor", personId],
    enabled: connected,
    queryFn: ({ signal }) => api<ActorProfile>("/actor/" + personId, { signal }),
    retry: false,
  });
  const wiki = useQuery({
    queryKey: ["actor-summary", name],
    enabled:
      !connected || tmdb.isError || (!!tmdb.data && (!tmdb.data.biography || !tmdb.data.photo)),
    queryFn: ({ signal }) => actorSummary(name, signal),
    staleTime: 86400000,
    retry: false,
  });
  const publicId = wiki.data?.id;
  const works = useQuery({
    queryKey: ["actor-titles", publicId, name],
    enabled: !!publicId && !tmdb.data,
    queryFn: ({ signal }) => filmography(publicId!, name, signal),
    staleTime: 86400000,
    retry: false,
  });
  const recent = cache.getQueryData<InfiniteData<{ titles: Title[] }>>(["cinemeta", ""]);
  const local = [
    ...(preview ? [preview.title] : []),
    ...extra,
    ...catalog,
    ...(recent?.pages.flatMap((page) => page.titles) ?? []),
  ];
  const titles = mergeCredits(name, tmdb.data?.titles ?? works.data ?? [], local, personId);
  const seen = titles.filter((t) => complete(t, p)).length;
  const shown = titles.filter((t) =>
    filter === "Movies"
      ? !t.series
      : filter === "Series"
        ? t.series
        : filter === "Unseen"
          ? !complete(t, p)
          : true,
  );
  const profile = preview?.title.castProfiles?.[name];
  const professional = tmdb.data?.photo || profile?.photo;
  const portrait = wiki.data?.portrait || preview?.portrait;
  const photo = professional || portrait?.url;
  const art = useArtworkTarget("actor-" + name, photo || "", 20);
  const backdrop = preview?.title.image || titles[0]?.image;
  const accent = useAccent(p.immersive, backdrop || photo || "", "#a8c7fe");
  const bio = tmdb.data?.biography || wiki.data?.biography;
  const introLength = small ? 175 : 270;
  const abbreviated = !!bio && bio.length > introLength;
  const intro =
    abbreviated && !expanded ? bio.slice(0, introLength).replace(/\s+\S*$/, "") + "…" : bio;
  const profileLoading = tmdb.isLoading || wiki.isLoading;
  const loading = !tmdb.data && (profileLoading || works.isLoading);
  const failed =
    !tmdb.data && (works.isError || wiki.isError || (tmdb.isError && !works.data && !loading));
  const source = tmdb.data?.biography
    ? "https://www.themoviedb.org/person/" + personId
    : wiki.data?.source;
  const biography = (
    <View style={{ gap: 10, maxWidth: 680, width: "100%" }}>
      {profileLoading && !bio && <Paragraph label="Loading biography" />}
      {!!bio && (
        <T size={small ? 14 : 15} color={soft} style={{ lineHeight: 22 }}>
          {intro}
        </T>
      )}
      <View style={{ ...wrap, gap: 16 }}>
        {abbreviated && (
          <Pressable accessibilityRole="button" hitSlop={5} onPress={() => expand(!expanded)}>
            <T weight="bold" size={13} color={accent}>
              {expanded ? "Show less" : "Read more"}
            </T>
          </Pressable>
        )}
        {!!source && (
          <Pressable
            accessibilityRole="link"
            hitSlop={5}
            style={{ ...row, gap: 5 }}
            onPress={() => open(source)}
          >
            <T size={12} color={dim}>
              {tmdb.data?.biography ? "TMDB" : "Wikipedia"}
            </T>
            <ExternalLink size={12} color={dim} />
          </Pressable>
        )}
        {!tmdb.data?.biography && !!wiki.data?.source && (
          <Pressable
            accessibilityRole="link"
            hitSlop={5}
            onPress={() => open("https://creativecommons.org/licenses/by-sa/4.0/")}
          >
            <T color={dim} size={12}>
              CC BY-SA 4.0
            </T>
          </Pressable>
        )}
        {!!photo && (
          <Pressable accessibilityRole="button" hitSlop={5} onPress={() => showCredits(true)}>
            <T color={dim} size={12}>
              Photo credits
            </T>
          </Pressable>
        )}
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: room }}>
      <EdgeScrollView
        onScroll={(e) => {
          art.scrollY.current = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={32}
      >
        <View
          style={{
            paddingHorizontal: gutter,
            paddingTop: 14 + insets.top,
            paddingBottom: 30,
            gap: small ? 18 : 24,
          }}
        >
          <View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: accent + "19", overflow: "hidden" },
            ]}
          >
            {!!backdrop && (
              <View
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  right: 0,
                  width: small ? "100%" : "75%",
                  opacity: 0.44,
                }}
              >
                <Art uri={backdrop} />
              </View>
            )}
            <LinearGradient
              colors={[room, room + "ab", room + "20"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              colors={["transparent", room + "6b", room]}
              style={StyleSheet.absoluteFill}
            />
          </View>
          <Button
            name="Back"
            icon={ArrowLeft}
            on={() => (router.canGoBack() ? router.back() : router.replace("/find"))}
            style={{ alignSelf: "flex-start", borderRadius: 24, backgroundColor: scrim }}
          />
          <View style={{ ...row, gap: small ? 18 : 32 }}>
            <Face
              node={art.target}
              onLayout={art.layout}
              size={small ? Math.min(132, content * 0.33) : 196}
              name={name}
              url={photo}
              loading={profileLoading}
            />
            <View style={{ flex: 1, gap: small ? 12 : 15, alignItems: "flex-start" }}>
              <T
                variant="title"
                accessibilityRole="header"
                size={small ? 28 : 44}
                style={{ lineHeight: small ? 33 : 50 }}
              >
                {name}
              </T>
              {!small && biography}
              <Button
                icon={favourite ? Check : Heart}
                text={favourite ? "Favourited" : "Favourite"}
                name={favourite ? "Remove from favourite actors" : "Favourite actor"}
                primary={!favourite}
                active={favourite}
                on={() => set({ actors: toggle(p.actors, name) })}
                style={{ borderRadius: 25, backgroundColor: favourite ? aisle : accent }}
              />
            </View>
          </View>
          {small && biography}
        </View>
        <View style={{ paddingHorizontal: gutter, gap: 18 }}>
          <View style={row}>
            <T variant="heading" size={23} style={{ flex: 1 }}>
              Filmography
            </T>
            {loading && shown.length ? (
              <ActivityIndicator accessibilityLabel="Loading filmography" color={accent} />
            ) : (
              titles.length > 0 && (
                <T size={13} color={dim}>
                  {seen} of {titles.length} watched
                </T>
              )
            )}
          </View>
          <View style={wrap}>
            {["All", "Movies", "Series", "Unseen"].map((label) => (
              <Button
                key={label}
                small
                text={label}
                active={filter === label}
                on={() => {
                  select(label);
                  more(24);
                }}
              />
            ))}
          </View>
          {failed && !loading && (
            <View style={row}>
              <T color={dim} style={{ flex: 1 }}>
                Some credits couldn’t load.
              </T>
              <Button
                small
                text="Retry"
                on={() => void (works.isError ? works : wiki.isError ? wiki : tmdb).refetch()}
              />
            </View>
          )}
          {loading && !shown.length && (
            <PosterGrid label="Loading filmography" cols={cols} width={poster} gap={gap} rows={2} />
          )}
          {!failed && !loading && !shown.length && (
            <T color={dim}>
              {titles.length ? "No titles match this filter." : "No credits available yet."}
            </T>
          )}
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "flex-start",
              columnGap: gap,
              rowGap: 24,
            }}
          >
            {shown.slice(0, limit).map((t) => (
              <View key={t.id}>
                <Poster t={t} p={p} act={act} width={poster} />
                {complete(t, p) && (
                  <View
                    pointerEvents="none"
                    style={{
                      position: "absolute",
                      top: 8,
                      left: 8,
                      backgroundColor: accent,
                      borderRadius: 18,
                      padding: 6,
                    }}
                  >
                    <Check color={room} size={16} />
                  </View>
                )}
              </View>
            ))}
          </View>
          {shown.length > limit && <Button text="Show more" on={() => more(limit + 24)} />}
          {!!publicId && !!works.data && !tmdb.data && (
            <Pressable
              accessibilityRole="link"
              onPress={() => open("https://www.wikidata.org/wiki/" + publicId)}
            >
              <T color={dim} size={12}>
                Acting credits from Wikidata
              </T>
            </Pressable>
          )}
        </View>
      </EdgeScrollView>
      {credits && (
        <PhotoCredits
          tmdb={!!professional}
          photos={!professional && portrait ? { [name]: portrait } : {}}
          close={() => showCredits(false)}
        />
      )}
      {act.toast}
    </View>
  );
}
