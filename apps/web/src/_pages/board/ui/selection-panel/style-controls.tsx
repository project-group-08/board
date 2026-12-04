"use client";

import { useBoard } from "apeiro/react";

import {
  Menu,
  MenuContent,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from "@/shared/ui/menu";
import { CompactValueButton } from "@/shared/ui/selection-toolbar";

import { strokeWidths } from "../../config/selection";
import {
  updateFill,
  updateStroke,
  updateStrokeWidth,
  type SelectionStyle,
} from "../../model/selection";
import { ColorSwatch } from "../color-swatch/color-swatch";

export function StyleControls({
  fill,
  fillUnthemed,
  stroke,
  strokeWidth,
}: SelectionStyle) {
  const board = useBoard();

  return (
    <>
      {fill !== undefined && (
        <ColorSwatch
          label="Заливка"
          color={fill}
          unthemed={fillUnthemed}
          onChange={(next) => board.selection.update(updateFill(next))}
        />
      )}
      {stroke !== undefined && (
        <ColorSwatch
          label="Обводка"
          color={stroke}
          onChange={(next) => board.selection.update(updateStroke(next))}
        />
      )}
      {strokeWidth !== undefined && (
        <StrokeWidthMenu
          width={strokeWidth}
          onChange={(next) => board.selection.update(updateStrokeWidth(next))}
        />
      )}
    </>
  );
}

function StrokeWidthMenu({
  width,
  onChange,
}: {
  width: number;
  onChange: (width: number) => void;
}) {
  return (
    <Menu>
      <MenuTrigger
        render={
          <CompactValueButton
            aria-label="Толщина линии"
            value={`${width} px`}
          />
        }
      />
      <MenuContent className="w-[160px]">
        <MenuRadioGroup
          value={String(width)}
          onValueChange={(next) => onChange(Number(next))}
        >
          {strokeWidths.map((value) => (
            <MenuRadioItem
              key={value}
              value={String(value)}
              icon={<StrokePreview width={value} />}
            >
              {value} px
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

function StrokePreview({ width }: { width: number }) {
  return (
    <span className="flex size-full items-center">
      <span
        className="bg-foreground block w-full rounded-full"
        style={{ height: Math.min(width, 12) }}
      />
    </span>
  );
}
