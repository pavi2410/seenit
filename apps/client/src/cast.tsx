import { useState } from "react";
import { Pressable, View } from "react-native";
import { Image } from "expo-image";
import { router } from "expo-router";
import { ArtworkLink } from "./artwork-motion";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import type { Title } from "@seenit/core";
import { T, dim, row, open } from "./ui";
import { Item, Sheet } from "./title-controls";
import { portraits, credits, fileKey, type Portrait } from "./portraits";
import { ExternalLink } from "lucide-react-native";

export function Face({
  name,
  url,
  accent,
  node,
  size,
  onLayout,
}: {
  name: string;
  url?: string;
  accent?: string;
  node?: React.Ref<React.ComponentRef<typeof View>>;
  size?: number;
  onLayout?: React.ComponentProps<typeof View>["onLayout"];
}) {
  const [failed, setFailed] = useState<string>();
  const words = (name.trim() || "?").split(/\s+/);
  const initials = (words[0][0] + (words.length > 1 ? words.at(-1)![0] : "")).toUpperCase();
  return (
    <View
      ref={node}
      onLayout={onLayout}
      collapsable={false}
      style={{
        width: size || "82%",
        aspectRatio: size ? 0.8 : 1,
        borderRadius: size ? 20 : 100,
        overflow: "hidden",
        backgroundColor: "#272932",
        justifyContent: "center",
        alignItems: "center",
        borderWidth: accent ? 2 : 1,
        borderColor: accent || "#ffffff18",
      }}
    >
      <T weight="bold" size={21} color={accent || "#cbceda"}>
        {initials}
      </T>
      {!!url && failed !== url && (
        <Image
          source={url}
          contentFit="cover"
          contentPosition={{ top: "24%" }}
          transition={130}
          onError={() => setFailed(url)}
          style={{ position: "absolute", inset: 0 }}
        />
      )}
    </View>
  );
}
export function PhotoCredits({
  photos,
  tmdb,
  close,
}: {
  photos: Record<string, Portrait>;
  tmdb: boolean;
  close: () => void;
}) {
  const files = Object.values(photos).map((p) => p.file);
  const { data, isFetching } = useQuery({
    queryKey: ["cast-credits", files],
    queryFn: ({ signal }) => credits(files, signal),
    enabled: files.length > 0,
    staleTime: 86400000,
    retry: false,
  });
  return (
    <Sheet title="Photo credits" subtitle="Portraits cropped for display" close={close}>
      {tmdb && (
        <Item
          title="The Movie Database"
          detail="Cast profile photos"
          external
          icon={ExternalLink}
          on={() => open("https://www.themoviedb.org/")}
        />
      )}
      {isFetching && <T color={dim}>Loading credits…</T>}
      {Object.entries(photos).map(([name, photo]) => {
        const credit = data?.[fileKey(photo.file)];
        return (
          <View key={name}>
            <Item
              title={name}
              detail={credit?.artist || "Wikimedia Commons"}
              external
              icon={ExternalLink}
              on={() =>
                open(
                  credit?.source ||
                    "https://commons.wikimedia.org/wiki/File:" +
                      encodeURIComponent(photo.file.slice(5)),
                )
              }
            />
            {!!credit?.license && (
              <Pressable
                disabled={!credit.licenseUrl}
                accessibilityRole={credit.licenseUrl ? "link" : "text"}
                style={{ paddingVertical: 10 }}
                onPress={() => open(credit.licenseUrl!)}
              >
                <T
                  size={13}
                  color={dim}
                  style={{ textDecorationLine: credit.licenseUrl ? "underline" : "none" }}
                >
                  {credit.license}
                </T>
              </Pressable>
            )}
          </View>
        );
      })}
    </Sheet>
  );
}
export function Cast({
  title,
  favourites,
  accent,
}: {
  title: Title;
  favourites: string[];
  accent: string;
}) {
  const cache = useQueryClient();
  const [showCredits, show] = useState(false);
  const [width, resize] = useState(0);
  const names = [...new Set(title.cast.filter((n) => n.trim()))];
  const missing = names
    .filter((n) => !title.castProfiles?.[n]?.photo && !n.includes("|"))
    .slice(0, 50);
  const { data: photos = {} } = useQuery({
    queryKey: ["cast-photos", missing],
    queryFn: ({ signal }) => portraits(missing, signal),
    enabled: missing.length > 0,
    staleTime: 86400000,
    gcTime: 3600000,
    retry: false,
  });
  const tmdb = names.some((name) => !!title.castProfiles?.[name]?.photo);
  if (!names.length && !title.director) return null;
  const columns = Math.max(3, Math.floor((width + 12) / 116));
  const size = Math.floor((width + 12) / columns) - 12;
  return (
    <View style={{ gap: 12 }} onLayout={(e) => resize(e.nativeEvent.layout.width)}>
      {!!names.length && (
        <>
          <View style={{ ...row, justifyContent: "space-between" }}>
            <T variant="heading" size={21}>
              Cast
            </T>
            {(tmdb || !!Object.keys(photos).length) && (
              <Pressable hitSlop={8} accessibilityRole="button" onPress={() => show(true)}>
                <T color={dim} size={12}>
                  Photo credits
                </T>
              </Pressable>
            )}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12, rowGap: 20 }}>
            {names.map((name) => {
              const profile = title.castProfiles?.[name],
                favourite = favourites.includes(name);
              const uri = profile?.photo || photos[name]?.url;
              const openActor = () => {
                const personId = profile?.personId?.toString();
                cache.setQueryData(["actor-preview", name, personId], {
                  title,
                  portrait: photos[name],
                });
                router.push({
                  pathname: "/actor/[name]",
                  params: { name, ...(personId ? { personId } : {}) },
                });
              };
              return (
                <ArtworkLink
                  key={name}
                  id={"actor-" + name}
                  radius={size * 0.41}
                  uri={uri}
                  onPress={openActor}
                >
                  {(node, press) => (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={name}
                      accessibilityHint="Explore filmography"
                      onPress={press}
                      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
                        width: size > 0 ? size : 86,
                        alignItems: "center",
                        gap: 7,
                        opacity: pressed ? 0.7 : 1,
                        transform: [{ scale: hovered ? 1.03 : 1 }],
                      })}
                    >
                      <Face
                        name={name}
                        url={uri}
                        node={node}
                        accent={favourite ? accent : undefined}
                      />
                      <T
                        weight="bold"
                        numberOfLines={2}
                        size={14}
                        style={{ textAlign: "center" }}
                        color={favourite ? accent : undefined}
                      >
                        {name}
                      </T>
                      {!!profile?.character && (
                        <T
                          color={dim}
                          size={12}
                          numberOfLines={2}
                          style={{ textAlign: "center", marginTop: -4 }}
                        >
                          {profile.character}
                        </T>
                      )}
                    </Pressable>
                  )}
                </ArtworkLink>
              );
            })}
          </View>
        </>
      )}
      {!!title.director && (
        <T color={dim} style={{ marginTop: 5 }}>
          Directed by {title.director}
        </T>
      )}
      {showCredits && <PhotoCredits photos={photos} tmdb={tmdb} close={() => show(false)} />}
    </View>
  );
}
