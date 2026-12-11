import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { BoardEditor } from "apeiro";
import { describe, expect, it, vi } from "vitest";

import { UndoRedo } from "./undo-redo";

const engine = vi.hoisted(() => ({
  canUndo: false,
  canRedo: false,
  board: {} as {
    readOnly: boolean;
    history: { undo: () => void; redo: () => void };
  },
}));

vi.mock("apeiro/react", () => ({
  useBoard: () => engine.board,
  useHistory: () => ({ canUndo: engine.canUndo, canRedo: engine.canRedo }),
  useBoardState: (select: (editor: BoardEditor) => unknown) =>
    select(engine.board as unknown as BoardEditor),
}));

function setup({ canUndo = false, canRedo = false, readOnly = false } = {}) {
  engine.canUndo = canUndo;
  engine.canRedo = canRedo;
  engine.board = {
    readOnly,
    history: { undo: vi.fn<() => void>(), redo: vi.fn<() => void>() },
  };
  render(<UndoRedo />);
  return { user: userEvent.setup(), history: engine.board.history };
}

const panel = () =>
  within(screen.getByRole("group", { name: "История изменений" }));

describe("UndoRedo", () => {
  it("отключает кнопки, когда движку нечего отменять и повторять", () => {
    setup();

    expect(panel().getByRole("button", { name: "Отменить" })).toBeDisabled();
    expect(panel().getByRole("button", { name: "Повторить" })).toBeDisabled();
  });

  it("отменяет и повторяет через историю движка", async () => {
    const { user, history } = setup({ canUndo: true, canRedo: true });

    await user.click(panel().getByRole("button", { name: "Отменить" }));
    await user.click(panel().getByRole("button", { name: "Повторить" }));

    expect(history.undo).toHaveBeenCalledOnce();
    expect(history.redo).toHaveBeenCalledOnce();
  });

  it("не показывается в режиме просмотра", () => {
    setup({ canUndo: true, readOnly: true });

    expect(
      screen.queryByRole("group", { name: "История изменений" }),
    ).not.toBeInTheDocument();
  });
});
