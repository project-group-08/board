import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { BoardEditor, Tool } from "apeiro";
import { describe, expect, it, vi } from "vitest";

import { Toolbar } from "./toolbar";

const engine = vi.hoisted(() => ({
  tool: "select" as string,
  board: {} as {
    readOnly: boolean;
    tools: { activate: (tool: string) => void };
    elements: { addFiles: (files: File[]) => Promise<string[]> };
  },
}));

vi.mock("apeiro/react", () => ({
  useBoard: () => engine.board,
  useTool: () => engine.tool,
  useBoardState: (select: (editor: BoardEditor) => unknown) =>
    select(engine.board as unknown as BoardEditor),
}));

function setup({ tool = "select", readOnly = false } = {}) {
  engine.tool = tool;
  engine.board = {
    readOnly,
    tools: { activate: vi.fn<(tool: string) => void>() },
    elements: {
      addFiles: vi.fn<(files: File[]) => Promise<string[]>>(() =>
        Promise.resolve([]),
      ),
    },
  };
  render(<Toolbar />);
  return { user: userEvent.setup(), board: engine.board };
}

const toolbar = () =>
  within(screen.getByRole("group", { name: "Инструменты доски" }));

describe("Toolbar", () => {
  it("отмечает инструмент, активный в движке", () => {
    setup({ tool: "rect" });

    expect(
      toolbar().getByRole("button", { name: "Прямоугольник" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      toolbar().getByRole("button", { name: "Выделение" }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it.each([
    ["Стикер", "sticky"],
    ["Текст", "text"],
    ["Стрелка", "connector"],
    ["Комментарий", "comment"],
    ["Выделение", "select"],
    ["Прямоугольник", "rect"],
    ["Карандаш", "pen"],
  ] satisfies [string, Tool][])(
    "кнопка «%s» включает инструмент %s",
    async (label, tool) => {
      const { user, board } = setup();

      await user.click(toolbar().getByRole("button", { name: label }));

      expect(board.tools.activate).toHaveBeenCalledWith(tool);
    },
  );

  it("выбор в меню группы включает инструмент", async () => {
    const { user, board } = setup();

    await user.click(toolbar().getByRole("button", { name: "Меню: Фигуры" }));
    await user.click(
      await screen.findByRole("menuitemradio", { name: /Эллипс/ }),
    );

    expect(board.tools.activate).toHaveBeenCalledWith("ellipse");
  });

  it("выбранные файлы отдаёт движку", async () => {
    const { user, board } = setup();
    const file = new File(["x"], "cat.png", { type: "image/png" });

    await user.upload(screen.getByTestId("board-media-input"), file);

    expect(board.elements.addFiles).toHaveBeenCalledWith([file]);
  });

  it("в режиме просмотра оставляет перемещение и комментарии", () => {
    setup({ readOnly: true });

    for (const label of ["Стикер", "Прямоугольник", "Текст", "Стрелка"]) {
      expect(toolbar().getByRole("button", { name: label })).toBeDisabled();
    }
    expect(toolbar().getByRole("button", { name: "Выделение" })).toBeEnabled();
    expect(
      toolbar().getByRole("button", { name: "Комментарий" }),
    ).toBeEnabled();
    expect(toolbar().getByText("Просмотр")).toBeInTheDocument();
  });

  it("у группы подсказка с выбранным инструментом и его клавишей", async () => {
    const { user } = setup({ tool: "ellipse" });

    await user.hover(toolbar().getByRole("button", { name: "Эллипс" }));

    expect(await screen.findByText("O")).toBeVisible();
  });
});
