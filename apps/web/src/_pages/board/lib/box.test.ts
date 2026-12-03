import type { Box } from "apeiro";
import { describe, expect, it } from "vitest";

import { boxBetween, toScreenBox, unionBoxes } from "./box";

const box = (minX: number, minY: number, maxX: number, maxY: number): Box => ({
  minX,
  minY,
  maxX,
  maxY,
});

describe("unionBoxes", () => {
  it("обнимает все рамки", () => {
    expect(unionBoxes([box(0, 10, 20, 30), box(-5, 15, 10, 40)])).toEqual(
      box(-5, 10, 20, 40),
    );
  });

  it("без рамок отдаёт null", () => {
    expect(unionBoxes([])).toBeNull();
  });

  it("не меняет переданную рамку", () => {
    const first = box(0, 0, 10, 10);
    unionBoxes([first, box(-10, -10, 0, 0)]);
    expect(first).toEqual(box(0, 0, 10, 10));
  });

  it("справляется с доской, где рамок больше, чем аргументов у функции", () => {
    const boxes = Array.from({ length: 200_000 }, (_, index) =>
      box(index, 0, index + 1, 1),
    );
    expect(unionBoxes(boxes)).toEqual(box(0, 0, 200_000, 1));
  });
});

describe("boxBetween", () => {
  it("упорядочивает углы", () => {
    expect(boxBetween({ x: 10, y: 0 }, { x: 0, y: 20 })).toEqual(
      box(0, 0, 10, 20),
    );
  });
});

describe("toScreenBox", () => {
  it("переводит углы рамки в экранные координаты", () => {
    const camera = {
      worldToScreen: ({ x, y }: { x: number; y: number }) => ({
        x: x * 2 + 100,
        y: y * 2,
      }),
    };
    expect(toScreenBox(camera, box(0, 0, 10, 20))).toEqual(
      box(100, 0, 120, 40),
    );
  });
});
