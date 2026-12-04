"use client";

import { useBoard, useHistory } from "apeiro/react";
import { Redo2, Undo2 } from "lucide-react";

import { BoardToolbar } from "@/shared/ui/board-toolbar";

import { useReadOnly } from "../../model/read-only";
import { BarButton } from "./bar-button";

export function UndoRedo() {
  const board = useBoard();
  const { canUndo, canRedo } = useHistory();
  const readOnly = useReadOnly();

  if (readOnly) return null;

  return (
    <BoardToolbar
      aria-label="История изменений"
      className="absolute bottom-[var(--space-16)] left-[var(--space-16)]"
    >
      <BarButton
        label="Отменить"
        shortcut="Ctrl + Z"
        icon={Undo2}
        disabled={!canUndo}
        onClick={() => board.history.undo()}
      />
      <BarButton
        label="Повторить"
        shortcut="Ctrl + Shift + Z"
        icon={Redo2}
        disabled={!canRedo}
        onClick={() => board.history.redo()}
      />
    </BoardToolbar>
  );
}
