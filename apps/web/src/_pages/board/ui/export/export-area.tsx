"use client";

import type { Vec2 } from "apeiro";
import { useBoard, useBoardState } from "apeiro/react";
import { useEffect, useRef, useState, type PointerEvent } from "react";

import { ExportAreaBar } from "@/shared/ui/export-area-bar";
import { useToast } from "@/shared/ui/toast";

import { boxBetween, toScreenBox } from "../../lib/box";
import { download } from "../../lib/download";
import { exportFileName } from "../../lib/export-file-name";
import { useBoardUi } from "../../model/board-ui";

type Frame = { start: Vec2; end: Vec2 };

export function ExportArea({ title }: { title: string }) {
  const active = useBoardUi((state) => state.exportAreaActive);
  if (!active) return null;
  return <ExportAreaMode title={title} />;
}

function ExportAreaMode({ title }: { title: string }) {
  const board = useBoard();
  const toast = useToast();
  const stop = useBoardUi((state) => state.stopExportArea);
  const dragging = useRef(false);
  const [frame, setFrame] = useState<Frame | null>(() => {
    const bounds = board.selection.bounds();
    return bounds
      ? {
          start: { x: bounds.minX, y: bounds.minY },
          end: { x: bounds.maxX, y: bounds.maxY },
        }
      : null;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") stop();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stop]);

  const toWorld = (event: PointerEvent) =>
    board.camera.clientToWorld(event.clientX, event.clientY);

  const area = frame ? boxBetween(frame.start, frame.end) : null;
  const empty = !area || area.maxX - area.minX < 1 || area.maxY - area.minY < 1;
  const screenBox = useBoardState(
    (editor) => area && toScreenBox(editor.camera, area),
  );

  const exportArea = async () => {
    if (empty) {
      toast.add({ variant: "error", title: "Выделите область рамкой" });
      return;
    }
    try {
      download(
        await board.exportImage({ area, scale: 2 }),
        exportFileName(title),
      );
      stop();
    } catch {
      toast.add({
        variant: "error",
        title: "Не удалось экспортировать область",
      });
    }
  };

  return (
    <>
      <div
        data-testid="export-area-overlay"
        className="absolute inset-0 z-20 cursor-crosshair touch-none"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          dragging.current = true;
          const point = toWorld(event);
          setFrame({ start: point, end: point });
        }}
        onPointerMove={(event) => {
          if (!dragging.current) return;
          const end = toWorld(event);
          setFrame((current) => current && { ...current, end });
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
      >
        {screenBox && (
          <div
            data-testid="export-area-frame"
            className="border-accent pointer-events-none absolute border-[1.5px] border-dashed shadow-[0_0_0_100vmax_var(--color-overlay)]"
            style={{
              left: screenBox.minX,
              top: screenBox.minY,
              width: screenBox.maxX - screenBox.minX,
              height: screenBox.maxY - screenBox.minY,
            }}
          >
            {!empty && (
              <span className="bg-accent-solid text-accent-foreground absolute top-full right-0 mt-[6px] rounded-[4px] px-[4px] font-mono text-[11px]/[16px] whitespace-nowrap">
                {`${Math.round(area.maxX - area.minX)} × ${Math.round(area.maxY - area.minY)}`}
              </span>
            )}
          </div>
        )}
      </div>
      <div className="absolute top-[var(--space-16)] left-1/2 z-30 max-w-[calc(100%-var(--space-32))] -translate-x-1/2">
        <ExportAreaBar onCancel={stop} onExport={() => void exportArea()} />
      </div>
    </>
  );
}
