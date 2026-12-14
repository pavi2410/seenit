import { View, Pressable } from "react-native";
import { Check, ChevronRight } from "lucide-react-native";
import { type Title, type Profile, complete, localDay } from "@seenit/core";
import { catalog, dateLabel } from "./data";
import { Art, row, T, dim, Section } from "./ui";

const collections = [
  {
    name: "Harry Potter",
    ids: [671, 672, 673, 674, 675, 767, 12444, 12445].map((n) => "movie-" + n),
  },
  { name: "Dune", ids: ["movie-438631", "movie-693134", "movie-1170608"] },
  { name: "Westeros", ids: ["tv-1399", "tv-94997", "tv-224372"] },
];
export function Collection({
  title,
  p,
  accent,
  show,
}: {
  title: Title;
  p: Profile;
  accent: string;
  show: (t: Title) => void;
}) {
  const group = collections.find((g) => g.ids.includes(title.id));
  if (!group) return null;
  const memberTitles = group.ids
    .map((id) => (id === title.id ? title : catalog.find((t) => t.id === id)))
    .filter((t): t is Title => !!t);
  const count = memberTitles.filter((t) => complete(t, p)).length;
  return (
    <Section title={group.name + " · " + count + " of " + memberTitles.length}>
      <T size={12} color={dim}>
        Release order
      </T>
      {memberTitles.map((t, i) => (
        <Pressable
          accessibilityRole="button"
          key={t.id}
          style={row}
          disabled={t.id === title.id}
          onPress={() => show(t)}
        >
          <View style={{ width: 38, height: 54, borderRadius: 5, overflow: "hidden" }}>
            <Art uri={t.poster} />
          </View>
          <View style={{ flex: 1 }}>
            <T variant="title" color={t.id === title.id ? accent : "#fff"}>
              {i + 1}. {t.name}
            </T>
            <T color={dim} size={12}>
              {t.date > localDay() ? dateLabel(t.date) : t.year}
              {p.progress[t.id] && !complete(t, p) ? "  ·  In progress" : ""}
            </T>
          </View>
          {complete(t, p) ? (
            <Check size={18} color={accent} />
          ) : t.id !== title.id ? (
            <ChevronRight color={dim} size={18} />
          ) : null}
        </Pressable>
      ))}
    </Section>
  );
}
