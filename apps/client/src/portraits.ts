type ImageInfo = {
  descriptionurl: string;
  extmetadata?: Record<string, { value: string }>;
};
type Page = {
  title: string;
  description?: string;
  extract?: string;
  pageprops?: { wikibase_item?: string };
  pageimage?: string;
  thumbnail?: { source: string; width: number; height: number };
  imageinfo?: ImageInfo[];
};
type Results = {
  pages: Page[];
  redirects?: { from: string; to: string }[];
  normalized?: { from: string; to: string }[];
};
export type Portrait = { url: string; file: string };
const key = (name: string) => name.replaceAll("_", " ").trim().normalize("NFC").toLowerCase();

async function query(
  titles: string[],
  params: Record<string, string>,
  signal: AbortSignal,
): Promise<Results> {
  const search = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    origin: "*",
    redirects: "1",
    titles: titles.join("|"),
    ...params,
  });
  const response = await fetch("https://en.wikipedia.org/w/api.php?" + search, {
    signal,
    headers: { "Api-User-Agent": "SeenIt/1.0 (movie and TV tracker)" },
  });
  if (!response.ok) throw Error("Portrait service unavailable");
  const result = await response.json();
  if (!Array.isArray(result.query?.pages)) throw Error("No portrait metadata");
  return result.query;
}

const isPerformer = (page: Page) =>
  /\b(actor|actress|comedian|performer|entertainer)\b/i.test(page.description ?? "");

export async function actorSummary(name: string, signal: AbortSignal) {
  if (!name || name.includes("|") || name.length > 150) return null;
  const result = await query(
    [name],
    {
      prop: "pageimages|description|extracts|pageprops",
      ppprop: "wikibase_item",
      exintro: "1",
      explaintext: "1",
      piprop: "thumbnail|name",
      pilicense: "free",
      pithumbsize: "500",
    },
    signal,
  );
  const page = result.pages[0];
  if (!page || !isPerformer(page)) return null;
  return {
    id: page.pageprops?.wikibase_item,
    biography: page.extract?.trim() || page.description,
    source: "https://en.wikipedia.org/wiki/" + encodeURIComponent(page.title),
    portrait: matchPortraits([name], result)[name],
  };
}

// Only match the requested person's page or an explicit redirect, never a fuzzy search result.
export function matchPortraits(names: string[], result: Results) {
  const pages = new Map(result.pages.map((page) => [key(page.title), page]));
  const aliases = new Map(
    [...(result.normalized ?? []), ...(result.redirects ?? [])].map((r) => [
      key(r.from),
      key(r.to),
    ]),
  );
  const matches: Record<string, Portrait> = Object.create(null);
  for (const name of names) {
    const requested = key(name);
    const page = pages.get(aliases.get(requested) ?? requested);
    const thumb = page?.thumbnail;
    if (
      !page?.pageimage ||
      !thumb ||
      !/^https:\/\/(thumb|upload)\.wikimedia\.org\//.test(thumb.source)
    )
      continue;
    if (!isPerformer(page) || thumb.width > thumb.height * 1.1) continue;
    matches[name] = { url: thumb.source, file: "File:" + page.pageimage };
  }
  return matches;
}
export async function portraits(names: string[], signal: AbortSignal) {
  const result = await query(
    names,
    {
      prop: "pageimages|description",
      pilicense: "free",
      piprop: "thumbnail|name",
      pithumbsize: "220",
      pilimit: "max",
    },
    signal,
  );
  return matchPortraits(names, result);
}

const plain = (html?: string) =>
  html
    ?.replace(/<[^>]*>/g, "")
    .replaceAll("&amp;", "&")
    .replaceAll("&nbsp;", " ")
    .replace(/\s+/g, " ")
    .trim();
export async function credits(files: string[], signal: AbortSignal) {
  const { pages } = await query(
    files,
    {
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|Attribution",
    },
    signal,
  );
  return Object.fromEntries(
    pages.map((page) => {
      const info = page.imageinfo?.[0];
      const meta = info?.extmetadata;
      return [
        key(page.title),
        {
          source: info?.descriptionurl,
          artist: plain(meta?.Attribution?.value) || plain(meta?.Artist?.value),
          license: plain(meta?.LicenseShortName?.value),
          licenseUrl: meta?.LicenseUrl?.value,
        },
      ];
    }),
  );
}
export const fileKey = key;
