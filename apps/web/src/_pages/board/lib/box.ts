import type { BoardEditor, Box, Vec2 } from "apeiro";

export function unionBoxes(boxes: Iterable<Box>): Box | null {
  let union: Box | null = null;
  for (const box of boxes) {
    if (union === null) {
      union = { ...box };
      continue;
    }
    union.minX = Math.min(union.minX, box.minX);
    union.minY = Math.min(union.minY, box.minY);
    union.maxX = Math.max(union.maxX, box.maxX);
    union.maxY = Math.max(union.maxY, box.maxY);
  }
  return union;
}

export function boxBetween(a: Vec2, b: Vec2): Box {
  return {
    minX: Math.min(a.x, b.x),
    minY: Math.min(a.y, b.y),
    maxX: Math.max(a.x, b.x),
    maxY: Math.max(a.y, b.y),
  };
}

export function toScreenBox(
  camera: Pick<BoardEditor["camera"], "worldToScreen">,
  box: Box,
): Box {
  const min = camera.worldToScreen({ x: box.minX, y: box.minY });
  const max = camera.worldToScreen({ x: box.maxX, y: box.maxY });
  return { minX: min.x, minY: min.y, maxX: max.x, maxY: max.y };
}
