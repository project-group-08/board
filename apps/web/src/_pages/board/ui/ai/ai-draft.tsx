"use client";

import type { BoardEditor, Box, NormalizedDraft } from "apeiro";
import { useBoard, useBoardState, usePreview } from "apeiro/react";

import { Button } from "@/shared/ui/button";

import { toScreenBox, unionBoxes } from "../../lib/box";

const PADDING = 16;
const BAR_HEIGHT = 44;
const BAR_GAP = 8;

export function AiDraft() {
  const draft = usePreview();
  if (!draft) return null;
  return <DraftOverlay draft={draft} />;
}

function DraftOverlay({ draft }: { draft: NormalizedDraft }) {
  const board = useBoard();
  const box = useBoardState((editor) => draftScreenBox(editor, draft));
  if (!box) return null;

  const frame = {
    left: box.minX - PADDING,
    top: box.minY - PADDING,
    width: box.maxX - box.minX + 2 * PADDING,
    height: box.maxY - box.minY + 2 * PADDING,
  };
  const barTop = frame.top - BAR_GAP - BAR_HEIGHT;

  return (
    <>
      <div
        aria-hidden="true"
        data-testid="ai-draft-frame"
        className="border-accent pointer-events-none! absolute rounded-[var(--radius-md)] border-[1.5px] border-dashed"
        style={frame}
      />
      <fieldset
        aria-label="Черновик ИИ"
        data-ai-keep=""
        className="border-border bg-background text-foreground absolute m-0 box-border flex h-[44px] min-w-0 items-center gap-[8px] rounded-[var(--radius-md)] border py-[3px] pr-[3px] pl-[11px]"
        style={{
          left: frame.left,
          top: barTop >= 0 ? barTop : frame.top + frame.height + BAR_GAP,
        }}
      >
        <span className="whitespace-nowrap [font:var(--type-label)]">
          Черновик ИИ
        </span>
        <Button variant="ghost" onClick={() => board.preview.discard()}>
          Отказаться
        </Button>
        <Button variant="accent" onClick={() => board.preview.apply()}>
          Применить
        </Button>
      </fieldset>
    </>
  );
}

function draftScreenBox(
  editor: BoardEditor,
  draft: NormalizedDraft,
): Box | null {
  const added = draft.add.flatMap((element) =>
    "width" in element
      ? [
          {
            minX: element.x,
            minY: element.y,
            maxX: element.x + element.width,
            maxY: element.y + element.height,
          },
        ]
      : [],
  );
  const touched = [
    ...draft.update.map(({ id }) => id),
    ...draft.remove,
  ].flatMap((id) => editor.scene.getBounds(id) ?? []);
  const world = unionBoxes([...added, ...touched]);
  return world && toScreenBox(editor.camera, world);
}
