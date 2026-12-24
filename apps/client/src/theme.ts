import { useQuery } from "@tanstack/react-query";
import { artworkColor } from "./palette";
import { bulb, room } from "./tokens";
// Mix artwork colour into the page background, as if the screen were lighting the room.
export function spill(accent: string, amount: number) {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return (
    "#" +
    [0, 1, 2]
      .map((i) =>
        Math.round(channel(room, i) * (1 - amount) + channel(accent, i) * amount)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
export function useAccent(enabled: boolean, uri: string, fallback: string) {
  const { data } = useQuery({
    queryKey: ["accent", uri],
    enabled: enabled && Boolean(uri),
    retry: false,
    staleTime: Infinity,
    queryFn: async () => {
      const rgb = await artworkColor(uri);
      if (!rgb) return null;
      const min = Math.min(...rgb),
        span = Math.max(...rgb) - min;
      if (span < 6) return null;
      // Keep the lightest and darkest channels within the readable pastel range.
      return "#" + rgb.map((x) => Math.round(152 + (99 * (x - min)) / span).toString(16)).join("");
    },
  });
  return enabled ? data || fallback : bulb;
}
