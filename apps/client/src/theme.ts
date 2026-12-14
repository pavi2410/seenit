import { useQuery } from "@tanstack/react-query";
import { artworkColor } from "./palette";
import { lime } from "./ui";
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
  return enabled ? data || fallback : lime;
}
