import type { Episode, Title } from "@seenit/core";

type Season = { total: number; watched: number; year?: string };

export function seasonGuide(t: Pick<Title, "episodes" | "year">, current: number, season: number) {
  const counts = new Map<number, Season>();
  const rows: { ep: Episode; index: number }[] = [];
  t.episodes.forEach((ep, index) => {
    const stats: Season = counts.get(ep.s) ?? { total: 0, watched: 0 };
    stats.total++;
    if (index < current) stats.watched++;
    // Use the air date as published, without shifting midnight across time zones.
    const year = ep.date.match(/^[1-9]\d{3}(?=-|$)/)?.[0];
    if (year && (!stats.year || year < stats.year)) stats.year = year;
    counts.set(ep.s, stats);
    if (ep.s === season) rows.push({ ep, index });
  });
  function label(s: number) {
    const year = counts.get(s)?.year || (s === 1 && t.year);
    return "Season " + s + (year ? " · " + year : "");
  }
  return { counts, rows, label };
}
