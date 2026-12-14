import { expect, test } from "bun:test";
import { matchPortraits } from "../src/portraits";

function portrait(title: string) {
  return {
    title,
    description: "Indian film actress",
    pageimage: title + ".jpg",
    thumbnail: {
      width: 220,
      height: 300,
      source: "https://upload.wikimedia.org/" + title + ".jpg",
    },
  };
}

test("portraits follow names and redirects even when results arrive out of order", () => {
  const photos = matchPortraits(["Lee", "Ada"], {
    pages: [portrait("Ada"), portrait("Lee (actor)")],
    redirects: [{ from: "Lee", to: "Lee (actor)" }],
  });
  expect(photos.Lee.file).toBe("File:Lee (actor).jpg");
  expect(photos.Ada.url).toBe("https://upload.wikimedia.org/Ada.jpg");
});

test("ambiguous, missing or unrelated photos leave the initials fallback intact", () => {
  const pages = [
    { ...portrait("Alex"), description: "Wikimedia disambiguation page" },
    { ...portrait("Bo"), description: "American golfer" },
    { title: "Casey" },
    { ...portrait("Dee"), thumbnail: { ...portrait("Dee").thumbnail, width: 600 } },
    {
      ...portrait("Eli"),
      thumbnail: { ...portrait("Eli").thumbnail, source: "https://example.com/image.jpg" },
    },
  ];
  expect(
    Object.keys(
      matchPortraits(
        pages.map((p) => p.title),
        { pages },
      ),
    ),
  ).toHaveLength(0);
});
