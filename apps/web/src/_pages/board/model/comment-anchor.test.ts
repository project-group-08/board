import type { Box, Vec2 } from "apeiro";
import { describe, expect, it } from "vitest";

import { anchorAt, anchoredPoint } from "./comment-anchor";

const boxes: Record<string, Box> = {
  card: { minX: 100, minY: 100, maxX: 300, maxY: 200 },
  sticky: { minX: 250, minY: 150, maxX: 400, maxY: 300 },
};

function inside(box: Box, { x, y }: Vec2) {
  return x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY;
}

const scene = {
  getBounds: (id: string) => boxes[id],
  hitTest: (point: Vec2) =>
    (["sticky", "card"] as const)
      .filter((id) => inside(boxes[id] as Box, point))
      .map((id) => ({ id }) as never)[0],
};

describe("anchorAt", () => {
  it("привязывает к элементу под точкой со смещением от его угла", () => {
    expect(anchorAt(scene, { x: 120, y: 130 })).toEqual({
      elementId: "card",
      offset: { x: 20, y: 30 },
    });
  });

  it("вне элементов комментарий свободный", () => {
    expect(anchorAt(scene, { x: 10, y: 10 })).toBeNull();
  });

  it("пока точка в своём элементе, не перескакивает на верхний", () => {
    expect(anchorAt(scene, { x: 280, y: 180 }, "card")?.elementId).toBe("card");
    expect(anchorAt(scene, { x: 280, y: 180 })?.elementId).toBe("sticky");
  });

  it("вынесенный за элемент привязывается к тому, что под точкой", () => {
    expect(anchorAt(scene, { x: 350, y: 250 }, "card")?.elementId).toBe(
      "sticky",
    );
    expect(anchorAt(scene, { x: 500, y: 500 }, "card")).toBeNull();
  });
});

describe("anchoredPoint", () => {
  it("следует за элементом и возвращается к запасной точке без него", () => {
    const anchor = { elementId: "card", offset: { x: 20, y: 30 } };

    expect(anchoredPoint(scene, { x: 0, y: 0 }, anchor)).toEqual({
      x: 120,
      y: 130,
    });
    expect(
      anchoredPoint(
        scene,
        { x: 5, y: 6 },
        { elementId: "gone", offset: { x: 1, y: 1 } },
      ),
    ).toEqual({ x: 5, y: 6 });
    expect(anchoredPoint(scene, { x: 5, y: 6 }, null)).toEqual({ x: 5, y: 6 });
  });
});
