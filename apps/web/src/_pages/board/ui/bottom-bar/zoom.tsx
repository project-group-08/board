"use client";

import { useBoard, useZoomPercent } from "apeiro/react";
import { Minus, Plus } from "lucide-react";

import { BoardToolbar } from "@/shared/ui/board-toolbar";
import { ZoomMenu } from "@/shared/ui/zoom-menu";

import { BarButton } from "./bar-button";

export function Zoom() {
  const board = useBoard();
  const zoomIn = () => board.camera.zoomTo("in");
  const zoomOut = () => board.camera.zoomTo("out");

  return (
    <BoardToolbar
      aria-label="Масштаб"
      className="absolute right-[var(--space-16)] bottom-[var(--space-16)]"
    >
      <BarButton
        label="Уменьшить"
        shortcut="Ctrl −"
        icon={Minus}
        onClick={zoomOut}
      />
      <ZoomPercent onZoomIn={zoomIn} onZoomOut={zoomOut} />
      <BarButton
        label="Увеличить"
        shortcut="Ctrl +"
        icon={Plus}
        onClick={zoomIn}
      />
    </BoardToolbar>
  );
}

function ZoomPercent({
  onZoomIn,
  onZoomOut,
}: {
  onZoomIn: () => void;
  onZoomOut: () => void;
}) {
  const board = useBoard();
  const percent = useZoomPercent();

  return (
    <ZoomMenu
      trigger={
        <button
          type="button"
          aria-label={`Масштаб ${percent}%`}
          className="text-foreground hover:bg-muted data-[popup-open]:bg-muted inline-flex h-[36px] w-[48px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-sm)] border-0 bg-transparent p-0 text-center [font:var(--type-label)] focus-visible:shadow-[var(--shadow-focus)] focus-visible:outline-2 focus-visible:outline-transparent"
        >
          {percent}%
        </button>
      }
      zoomPercent={percent}
      onShowAll={() => board.camera.zoomTo("fit")}
      onShowSelection={() => board.camera.zoomTo("selection")}
      onZoomIn={onZoomIn}
      onZoomOut={onZoomOut}
      onSetZoom={(value) => board.camera.zoomTo(value / 100)}
    />
  );
}
