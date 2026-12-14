import type { Title } from "@seenit/core";
import { normalize } from "./cinemeta";
import type { Portrait } from "./portraits";

export type ActorPreview = { title: Title; portrait?: Portrait };
type Binding = {
  imdb: { value: string };
  kind: { value: string };
  title: { value: string };
  year?: { value: string };
};

// Only use IDs from a matched biography. Never interpolate a person's name into SPARQL.
export async function filmography(id: string, name: string, signal: AbortSignal) {
  if (!/^Q[1-9]\d+$/.test(id)) throw Error("Invalid Wikidata identifier");
  const query = `SELECT ?imdb ?title ?kind ?rank (MIN(YEAR(?date)) AS ?year) WHERE {
    { ?item wdt:P161 wd:${id} } UNION { ?item wdt:P725 wd:${id} }
    ?item wdt:P345 ?imdb; wdt:P31 ?kind; rdfs:label ?title; wikibase:sitelinks ?rank .
    FILTER(LANG(?title)="en")
    VALUES ?kind {wd:Q11424 wd:Q5398426 wd:Q1259759 wd:Q24869 wd:Q506240 wd:Q202866}
    OPTIONAL { ?item wdt:P577 ?date }
  } GROUP BY ?imdb ?title ?kind ?rank ORDER BY DESC(?rank) LIMIT 300`;
  const response = await fetch(
    "https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(query),
    {
      signal,
      headers: { "Api-User-Agent": "SeenIt/1.0 (movie and TV tracker)" },
    },
  );
  if (!response.ok) throw Error("Filmography unavailable");
  const rows: Binding[] = (await response.json()).results.bindings;
  return normalizeCredits(name, rows);
}

export function normalizeCredits(name: string, rows: Binding[]) {
  const titles: Title[] = [];
  for (const row of rows) {
    const id = row.imdb.value;
    if (!/^tt\d{5,12}$/.test(id)) continue;
    const t = normalize(
      {
        type: /\/(Q5398426|Q1259759)$/.test(row.kind.value) ? "series" : "movie",
        name: row.title.value,
        id,
        cast: [name],
        year: row.year?.value,
        poster: "https://images.metahub.space/poster/small/" + id + "/img",
        background: "https://images.metahub.space/background/medium/" + id + "/img",
      },
      false,
    );
    titles.push(t);
  }
  return titles;
}

export function mergeCredits(name: string, credits: Title[], local: Title[], personId?: string) {
  const titles = new Map<string, Title>();
  for (const t of credits) {
    if (!titles.has(t.id)) titles.set(t.id, t);
  }
  for (const t of local) {
    const previous = titles.get(t.id);
    const actorId = t.castProfiles?.[name]?.personId;
    if (
      !previous &&
      (!t.cast.includes(name) || (personId && actorId && String(actorId) !== personId))
    )
      continue;
    // A cast list may be truncated. Keep the tracked episode list even if the
    // actor only appears in the full credits and not in the title preview.
    if (
      !previous ||
      (!previous.overview && t.overview) ||
      (!previous.episodes.length && t.episodes.length)
    )
      titles.set(t.id, t);
  }
  return Array.from(titles.values());
}
