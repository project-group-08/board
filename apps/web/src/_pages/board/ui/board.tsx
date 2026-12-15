"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import {
  boardQueryOptions,
  boardVersionsQueryOptions,
  commentThreadsQueryOptions,
} from "@/shared/api";
import { TooltipProvider } from "@/shared/ui/tooltip";

import { useBoardEvents } from "../api/board-events";
import { BoardUiProvider } from "../model/board-ui";
import type { CanvasState } from "./board-canvas";
import type { BoardProgress } from "./board-loading";
import { BoardLoadError } from "./board-message";
import { LiveBoard } from "./live-board";

type BoardProps = {
  boardId: string;
  onProgress: (progress: BoardProgress) => void;
};

export const Board = ({ boardId, onProgress }: BoardProps) => (
  <BoardUiProvider>
    <BoardLoader boardId={boardId} onProgress={onProgress} />
  </BoardUiProvider>
);

// Название и роль приходят по REST; пока их нет, живую доску не открываем.
const BoardLoader = ({ boardId, onProgress }: BoardProps) => {
  const board = useQuery(boardQueryOptions(boardId));
  const comments = useQuery({
    ...commentThreadsQueryOptions(boardId),
    enabled: board.isSuccess,
  });
  const versions = useInfiniteQuery({
    ...boardVersionsQueryOptions(boardId),
    enabled: board.isSuccess,
  });
  const [canvas, setCanvas] = useState<CanvasState>("loading");
  useBoardEvents(boardId);

  const steps = [
    board.isSuccess,
    canvas === "ready",
    !comments.isPending,
    !versions.isPending,
  ];
  const percent = Math.round(
    (steps.filter(Boolean).length / steps.length) * 100,
  );
  const failed = board.isError || canvas === "failed";

  useEffect(() => {
    onProgress({ percent, failed });
  }, [onProgress, percent, failed]);

  if (board.isError) {
    return (
      <BoardLoadError
        error={board.error}
        onRetry={() => void board.refetch()}
      />
    );
  }
  if (!board.isSuccess) return null;

  return (
    <div className="h-full w-full" inert={!failed && percent < 100}>
      <TooltipProvider>
        <LiveBoard
          boardId={boardId}
          title={board.data.title}
          role={board.data.role}
          onCanvasChange={setCanvas}
        />
      </TooltipProvider>
    </div>
  );
};
