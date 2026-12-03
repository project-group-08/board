import type { Vec2 } from "apeiro";
import { useRef } from "react";

import { Avatar } from "@/shared/ui/avatar";

export const PIN_SIZE = 40;

const DRAG_THRESHOLD = 3;

export type PinDrag = {
  start: () => void;
  move: (from: Vec2, to: Vec2) => void;
};

export function CommentPin({
  at,
  name,
  fallback,
  open,
  onClick,
  drag,
}: {
  at: Vec2;
  name: string;
  fallback: string;
  open: boolean;
  onClick?: () => void;
  drag: PinDrag;
}) {
  const gesture = useRef<{ from: Vec2; moved: boolean } | null>(null);
  const dragged = useRef(false);

  return (
    <button
      type="button"
      data-comment-keep=""
      aria-label={`Комментарий: ${name}`}
      aria-expanded={open}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        gesture.current = {
          from: { x: event.clientX, y: event.clientY },
          moved: false,
        };
      }}
      onPointerMove={(event) => {
        const current = gesture.current;
        if (!current) return;
        const to = { x: event.clientX, y: event.clientY };
        if (
          !current.moved &&
          Math.hypot(to.x - current.from.x, to.y - current.from.y) <
            DRAG_THRESHOLD
        )
          return;
        if (!current.moved) {
          current.moved = true;
          drag.start();
        }
        drag.move(current.from, to);
      }}
      onPointerUp={() => {
        dragged.current = gesture.current?.moved ?? false;
        gesture.current = null;
      }}
      onPointerCancel={() => {
        gesture.current = null;
      }}
      onClick={() => {
        if (dragged.current) {
          dragged.current = false;
          return;
        }
        onClick?.();
      }}
      className={`bg-background pointer-events-auto absolute box-border flex cursor-grab touch-none rounded-[20px] rounded-bl-[4px] border p-[3px] shadow-[var(--shadow-floating)] focus-visible:shadow-[var(--shadow-focus)] focus-visible:outline-2 focus-visible:outline-transparent active:cursor-grabbing ${open ? "border-accent" : "border-border hover:border-dot"}`}
      style={{ left: at.x, top: at.y - PIN_SIZE }}
    >
      <span aria-hidden="true" className="flex">
        <Avatar name={name} fallback={fallback} />
      </span>
    </button>
  );
}
