import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ZoomTarget } from "apeiro";
import { describe, expect, it, vi } from "vitest";

import { Zoom } from "./zoom";

const engine = vi.hoisted(() => ({
  percent: 100,
  board: {} as { camera: { zoomTo: (target: unknown) => void } },
}));

vi.mock("apeiro/react", () => ({
  useBoard: () => engine.board,
  useZoomPercent: () => engine.percent,
}));

function setup(percent = 100) {
  engine.percent = percent;
  engine.board = { camera: { zoomTo: vi.fn<(target: unknown) => void>() } };
  render(<Zoom />);
  return { user: userEvent.setup(), camera: engine.board.camera };
}

const panel = () => within(screen.getByRole("group", { name: "Масштаб" }));

describe("Zoom", () => {
  it("показывает масштаб из движка", () => {
    setup(150);

    expect(
      panel().getByRole("button", { name: "Масштаб 150%" }),
    ).toHaveTextContent("150%");
  });

  it.each([
    ["Уменьшить", "out"],
    ["Увеличить", "in"],
  ] satisfies [string, ZoomTarget][])(
    "кнопка «%s» меняет масштаб на %s",
    async (label, target) => {
      const { user, camera } = setup();

      await user.click(panel().getByRole("button", { name: label }));

      expect(camera.zoomTo).toHaveBeenCalledWith(target);
    },
  );

  it.each([
    [/Показать всё/, "fit"],
    [/К выделению/, "selection"],
  ] satisfies [RegExp, ZoomTarget][])(
    "пункт меню %s вызывает zoomTo(%s)",
    async (name, target) => {
      const { user, camera } = setup();

      await user.click(panel().getByRole("button", { name: "Масштаб 100%" }));
      await user.click(await screen.findByRole("menuitem", { name }));

      expect(camera.zoomTo).toHaveBeenCalledWith(target);
    },
  );

  it("выбор процента переводит его в масштаб движка", async () => {
    const { user, camera } = setup();

    await user.click(panel().getByRole("button", { name: "Масштаб 100%" }));
    await user.click(
      await screen.findByRole("menuitemradio", { name: /200%/ }),
    );

    expect(camera.zoomTo).toHaveBeenCalledWith(2);
  });
});
