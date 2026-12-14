import { test, expect } from "bun:test";
import { artworkFrame, visibleFrame } from "../src/artwork-frame";

const screen = { width: 390, height: 844 };
const card = { x: 190, y: 440, width: 160, height: 240 };
const hero = { x: 0, y: 47, width: 390, height: 318 };

test("artwork joins the tapped card and safe-area header in both directions", () => {
  const poster = { left: 190, top: 440, width: 160, height: 240, borderRadius: 13 };
  const header = { left: 0, top: 47, width: 390, height: 318, borderRadius: 0 };
  for (const back of [true, false]) {
    expect(artworkFrame(card, hero, 13, 0, back)).toEqual(back ? header : poster);
    expect(artworkFrame(card, hero, 13, 1, back)).toEqual(back ? poster : header);
    const mid = artworkFrame(card, hero, 13, 0.5, back);
    expect(mid.width).toBeGreaterThan(card.width);
    expect(mid.width).toBeLessThan(hero.width);
  }
});

test("partly visible rail cards are valid, detached or offscreen cards are skipped", () => {
  const edge = { ...card, x: -35 };
  expect(visibleFrame(edge, screen)).toEqual(edge);
  for (const delta of [{ width: 0 }, { x: -160 }, { x: 390 }, { y: -240 }, { y: 850 }]) {
    expect(visibleFrame({ ...card, ...delta }, screen)).toBeNull();
  }
});
