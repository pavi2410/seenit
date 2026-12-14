export type Frame = { x: number; y: number; width: number; height: number };

// Keep only primitive values. DOMRect and native view instances cannot be sent to a worklet.
export function visibleFrame(rect: Frame, window: Pick<Frame, "width" | "height">) {
  const { x, y, width, height } = rect;
  if (!(
    width > 0 &&
    height > 0 &&
    x < window.width &&
    y < window.height &&
    x + width > 0 &&
    y + height > 0
  ))
    return null;
  return { x, y, width, height };
}

export function artworkFrame(
  card: Frame,
  hero: Frame,
  radius: number,
  time: number,
  closing: boolean,
  targetRadius = 0,
) {
  "worklet";
  const p = closing ? 1 - time * time * (3 - 2 * time) : 1 - (1 - time) ** 3;
  return {
    left: card.x + (hero.x - card.x) * p,
    top: card.y + (hero.y - card.y) * p,
    width: card.width + (hero.width - card.width) * p,
    height: card.height + (hero.height - card.height) * p,
    borderRadius: radius * (1 - p) + targetRadius * p,
  };
}
