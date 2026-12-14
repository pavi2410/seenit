import { test, expect } from "bun:test";
import { artworkFrame, visibleFrame } from "../src/artwork-frame";

const screen = { width: 390, height: 844 };
const card = { x: 190, y: 440, width: 160, height: 240 };
const hero = { x: 0, y: 0, width: 390, height: 365 };

test("artwork joins the tapped card and edge-to-edge header in both directions", () => {
  const poster = { left: 190, top: 440, width: 160, height: 240, borderRadius: 13 };
  const header = { left: 0, top: 0, width: 390, height: 365, borderRadius: 0 };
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

test("cast photos change from a circle to a rounded profile and back", () => {
  const portrait = { x: 18, y: 76, width: 132, height: 165 };
  expect(artworkFrame(card, portrait, 51, 1, false, 20).borderRadius).toBe(20);
  expect(artworkFrame(card, portrait, 51, 1, true, 20).borderRadius).toBe(51);
});
