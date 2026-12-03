import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Box, Vec2 } from "apeiro";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BoardUiProvider, useBoardUi } from "../../model/board-ui";
import { CommentsProvider } from "../../model/comments";
import { CommentsLayer } from "./comments-layer";

const elements = new Map<string, Box>();

const board = {
  scene: {
    getBounds: (id: string) => elements.get(id),
    hitTest: ({ x, y }: Vec2) => {
      for (const [id, box] of elements)
        if (x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY)
          return { id };
      return undefined;
    },
  },
  camera: {
    x: 0,
    y: 0,
    zoom: 1,
    worldToScreen: ({ x, y }: Vec2) => ({ x: x + 100, y }),
    clientToWorld: (x: number, y: number) => ({ x: x - 100, y }),
  },
};

const changeListeners = new Set<() => void>();
const boardReads = { count: 0 };

vi.mock("apeiro/react", async () => {
  const { useEffect } = await import("react");
  return {
    useBoard: () => board,
    useBoardState: (select: (editor: unknown) => unknown) => {
      boardReads.count++;
      return select(board);
    },
    useBoardChange: (listener: () => void) => {
      useEffect(() => {
        changeListeners.add(listener);
        return () => {
          changeListeners.delete(listener);
        };
      });
    },
  };
});

HTMLElement.prototype.setPointerCapture = () => undefined;

const toolClickAt: Vec2 = { x: 20, y: 300 };

function ToolClick() {
  const startComment = useBoardUi((state) => state.startComment);
  return (
    <button type="button" onClick={() => startComment(toolClickAt)}>
      Клик инструментом
    </button>
  );
}

function setup() {
  const user = userEvent.setup();
  const tree = () => (
    <BoardUiProvider>
      <CommentsProvider>
        <ToolClick />
        <CommentsLayer />
      </CommentsProvider>
    </BoardUiProvider>
  );
  const view = render(tree());
  const clickWithTool = () =>
    user.click(screen.getByRole("button", { name: "Клик инструментом" }));
  const boardChanged = () =>
    act(() => {
      for (const listener of changeListeners) listener();
      view.rerender(tree());
    });
  return { user, clickWithTool, boardChanged };
}

const card: Box = { minX: 0, minY: 250, maxX: 100, maxY: 350 };
const moved = (box: Box, dx: number): Box => ({
  ...box,
  minX: box.minX + dx,
  maxX: box.maxX + dx,
});

const thread = () =>
  within(screen.getByRole("region", { name: "Комментарий" }));

describe("Комментарии", () => {
  beforeEach(() => {
    elements.clear();
    boardReads.count = 0;
  });

  it("без обсуждений слой не подписывается на камеру и элементы", () => {
    setup();

    expect(boardReads.count).toBe(0);
  });

  it("клик инструментом открывает форму с курсором в поле", async () => {
    const { clickWithTool } = setup();

    await clickWithTool();

    const form = within(
      screen.getByRole("region", { name: "Новый комментарий" }),
    );
    expect(
      form.getByRole("textbox", { name: "Текст комментария" }),
    ).toHaveFocus();
    expect(form.getByRole("button", { name: "Отправить" })).toBeDisabled();
    expect(form.queryByRole("heading")).not.toBeInTheDocument();
  });

  it("отправленный комментарий ставит значок в точку и открывает обсуждение", async () => {
    const { user, clickWithTool } = setup();
    await clickWithTool();

    await user.keyboard("Нужен кэш перед базой?{Enter}");

    const pin = screen.getByRole("button", { name: "Комментарий: Вы" });
    expect(pin).toHaveStyle({ left: "120px", top: "260px" });
    expect(pin).toHaveAttribute("aria-expanded", "true");
    expect(thread().getByText("Нужен кэш перед базой?")).toBeInTheDocument();
    expect(
      screen.queryByRole("region", { name: "Новый комментарий" }),
    ).not.toBeInTheDocument();
  });

  it("отвечает в обсуждении", async () => {
    const { user, clickWithTool } = setup();
    await clickWithTool();
    await user.keyboard("Вопрос{Enter}");

    await user.type(
      thread().getByRole("textbox", { name: "Ответ" }),
      "Да, вынесем в Redis{Enter}",
    );

    expect(
      thread()
        .getAllByRole("listitem")
        .map((item) => item.textContent),
    ).toEqual([
      expect.stringContaining("Вопрос"),
      expect.stringContaining("Да, вынесем в Redis"),
    ]);
    expect(thread().getByRole("textbox", { name: "Ответ" })).toHaveValue("");
  });

  it("«Решено» убирает обсуждение с доски", async () => {
    const { user, clickWithTool } = setup();
    await clickWithTool();
    await user.keyboard("Вопрос{Enter}");

    await user.click(
      thread().getByRole("button", { name: "Отметить решённым" }),
    );

    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Комментарий: Вы" }),
    ).not.toBeInTheDocument();
  });

  it("закрывается кликом мимо и открывается снова по значку", async () => {
    const { user, clickWithTool } = setup();
    await clickWithTool();
    await user.keyboard("Вопрос{Enter}");

    await user.click(document.body);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Комментарий: Вы" }));
    expect(thread().getByText("Вопрос")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("отправляет кнопкой в поле, Escape отменяет новый комментарий", async () => {
    const { user, clickWithTool } = setup();

    await clickWithTool();
    await user.keyboard("Черновик{Escape}");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /^Комментарий/ }),
    ).not.toBeInTheDocument();

    await clickWithTool();
    await user.keyboard("Вопрос");
    await user.click(screen.getByRole("button", { name: "Отправить" }));
    expect(thread().getByText("Вопрос")).toBeInTheDocument();
  });

  it("значок перетаскивается и после этого обсуждение не открывается", async () => {
    const { user, clickWithTool } = setup();
    await clickWithTool();
    await user.keyboard("Вопрос{Enter}");
    await user.keyboard("{Escape}");

    const pin = screen.getByRole("button", { name: "Комментарий: Вы" });
    fireEvent.pointerDown(pin, { button: 0, clientX: 130, clientY: 280 });
    fireEvent.pointerMove(pin, { clientX: 180, clientY: 310 });
    fireEvent.pointerUp(pin);
    fireEvent.click(pin);

    expect(pin).toHaveStyle({ left: "170px", top: "290px" });
    expect(pin).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });

  it("лёгкое дрожание при клике не считается перетаскиванием", async () => {
    const { user, clickWithTool } = setup();
    await clickWithTool();
    await user.keyboard("Вопрос{Enter}");
    await user.keyboard("{Escape}");

    const pin = screen.getByRole("button", { name: "Комментарий: Вы" });
    fireEvent.pointerDown(pin, { button: 0, clientX: 130, clientY: 280 });
    fireEvent.pointerMove(pin, { clientX: 131, clientY: 281 });
    fireEvent.pointerUp(pin);
    fireEvent.click(pin);

    expect(pin).toHaveStyle({ left: "120px", top: "260px" });
    expect(thread().getByText("Вопрос")).toBeInTheDocument();
  });
  it("комментарий на элементе двигается вместе с ним", async () => {
    elements.set("card", card);
    const { user, clickWithTool, boardChanged } = setup();
    await clickWithTool();
    await user.keyboard("Вопрос{Enter}");

    elements.set("card", moved(card, 50));
    boardChanged();

    expect(screen.getByRole("button", { name: "Комментарий: Вы" })).toHaveStyle(
      { left: "170px", top: "260px" },
    );
  });

  it("вынесенный за элемент комментарий от него отвязывается", async () => {
    elements.set("card", card);
    const { user, clickWithTool, boardChanged } = setup();
    await clickWithTool();
    await user.keyboard("Вопрос{Enter}");
    await user.keyboard("{Escape}");

    const pin = screen.getByRole("button", { name: "Комментарий: Вы" });
    fireEvent.pointerDown(pin, { button: 0, clientX: 130, clientY: 280 });
    fireEvent.pointerMove(pin, { clientX: 330, clientY: 280 });
    fireEvent.pointerUp(pin);

    elements.set("card", moved(card, 50));
    boardChanged();

    expect(pin).toHaveStyle({ left: "320px", top: "260px" });
  });

  it("после удаления элемента комментарий остаётся на его последнем месте", async () => {
    elements.set("card", card);
    const { user, clickWithTool, boardChanged } = setup();
    await clickWithTool();
    await user.keyboard("Вопрос{Enter}");

    elements.set("card", moved(card, 50));
    boardChanged();
    elements.delete("card");
    boardChanged();

    expect(screen.getByRole("button", { name: "Комментарий: Вы" })).toHaveStyle(
      { left: "170px", top: "260px" },
    );
  });
});
