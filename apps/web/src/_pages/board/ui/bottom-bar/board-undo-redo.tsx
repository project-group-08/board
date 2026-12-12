"use client";

import { useBoard, useHistory } from "apeiro/react";

import { UndoRedo } from "@/shared/ui/undo-redo";

export const BoardUndoRedo = () => {
  const board = useBoard();
  const { canUndo, canRedo } = useHistory();

  return (
    <UndoRedo
      className="absolute bottom-4 left-4 z-10"
      canUndo={canUndo}
      canRedo={canRedo}
      onUndo={() => board.history.undo()}
      onRedo={() => board.history.redo()}
    />
  );
};
