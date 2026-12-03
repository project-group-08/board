import type { Box, Scene, Vec2 } from "apeiro";

export type CommentAnchor = { elementId: string; offset: Vec2 };

type SceneLookup = Pick<Scene, "hitTest" | "getBounds">;

function contains(box: Box, point: Vec2) {
  return (
    point.x >= box.minX &&
    point.x <= box.maxX &&
    point.y >= box.minY &&
    point.y <= box.maxY
  );
}

export function anchorAt(
  scene: SceneLookup,
  at: Vec2,
  currentId: string | null = null,
): CommentAnchor | null {
  const current = currentId ? scene.getBounds(currentId) : undefined;
  const elementId =
    current && contains(current, at) ? currentId : scene.hitTest(at)?.id;
  if (!elementId) return null;
  const bounds = scene.getBounds(elementId);
  if (!bounds) return null;
  return {
    elementId,
    offset: { x: at.x - bounds.minX, y: at.y - bounds.minY },
  };
}

export function anchoredPoint(
  scene: Pick<Scene, "getBounds">,
  at: Vec2,
  anchor: CommentAnchor | null,
): Vec2 {
  const bounds = anchor ? scene.getBounds(anchor.elementId) : undefined;
  if (!anchor || !bounds) return at;
  return {
    x: bounds.minX + anchor.offset.x,
    y: bounds.minY + anchor.offset.y,
  };
}
