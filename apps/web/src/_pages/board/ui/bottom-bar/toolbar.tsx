"use client";

import type { Tool } from "apeiro";
import { useBoard, useTool } from "apeiro/react";
import { useRef, useState } from "react";

import { BoardToolbar, BoardToolbarViewLabel } from "@/shared/ui/board-toolbar";
import { MenuRadioGroup, MenuRadioItem } from "@/shared/ui/menu";
import { Separator } from "@/shared/ui/separator";
import { ToolButton as BaseToolButton } from "@/shared/ui/tool-button";
import { ToolGroup as BaseToolGroup } from "@/shared/ui/tool-group";
import { Tooltip } from "@/shared/ui/tooltip";

import { iconProps } from "../../config/icons";
import type { IconOption, IconOptions } from "../../config/options";
import {
  commentTool,
  connectorTool,
  drawingTools,
  mediaAccept,
  mediaKinds,
  pointerTools,
  shapeTools,
  stickyTool,
  textTool,
  type MediaKind,
} from "../../config/tools";
import { useReadOnly } from "../../model/read-only";

type ToolProps = {
  tool: Tool;
  disabled?: boolean;
  onSelect: (tool: Tool) => void;
};

export function Toolbar() {
  const board = useBoard();
  const tool = useTool();
  const readOnly = useReadOnly();

  const common: ToolProps = {
    tool,
    onSelect: (next) => board.tools.activate(next),
  };
  const editing: ToolProps = { ...common, disabled: readOnly };

  return (
    <BoardToolbar aria-label="Инструменты доски" className="min-w-0">
      <ToolGroup label="Перемещение" options={pointerTools} {...common} />
      <Separator orientation="vertical" decorative />
      <ToolButton option={stickyTool} {...editing} />
      <ToolGroup label="Фигуры" options={shapeTools} {...editing} />
      <ToolButton option={textTool} {...editing} />
      <ToolButton option={connectorTool} {...editing} />
      <ToolGroup label="Рисование" options={drawingTools} {...editing} />
      <MediaGroup disabled={readOnly} />
      <Separator orientation="vertical" decorative />
      <ToolButton option={commentTool} {...common} />
      {readOnly && (
        <>
          <Separator orientation="vertical" decorative />
          <BoardToolbarViewLabel />
        </>
      )}
    </BoardToolbar>
  );
}

function ToolButton({
  option,
  tool,
  disabled,
  onSelect,
}: ToolProps & { option: IconOption<Tool> }) {
  const Icon = option.icon;

  return (
    <Tooltip label={option.label} shortcut={option.shortcut}>
      <BaseToolButton
        aria-label={option.label}
        selected={tool === option.value}
        disabled={disabled}
        onClick={() => onSelect(option.value)}
      >
        <Icon {...iconProps} />
      </BaseToolButton>
    </Tooltip>
  );
}

function ToolGroup({
  label,
  options,
  tool,
  disabled,
  onSelect,
}: ToolProps & { label: string; options: IconOptions<Tool> }) {
  const value = useLastSelected(options, tool);

  return (
    <OptionGroup
      label={label}
      options={options}
      value={value}
      selected={tool === value}
      disabled={disabled}
      onSelect={onSelect}
    />
  );
}

function MediaGroup({ disabled }: { disabled: boolean }) {
  const board = useBoard();
  const [kind, setKind] = useState<MediaKind>("image");
  const input = useRef<HTMLInputElement>(null);

  const pick = (next: MediaKind) => {
    setKind(next);
    if (!input.current) return;
    input.current.accept = mediaAccept[next];
    input.current.click();
  };

  return (
    <>
      <OptionGroup
        label="Медиа"
        options={mediaKinds}
        value={kind}
        disabled={disabled}
        menuWidth={264}
        onSelect={pick}
      />
      <input
        ref={input}
        type="file"
        multiple
        hidden
        data-testid="board-media-input"
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          if (files.length > 0) void board.elements.addFiles(files);
        }}
      />
    </>
  );
}

function OptionGroup<Value extends string>({
  label,
  options,
  value,
  selected = false,
  disabled = false,
  menuWidth = 216,
  onSelect,
}: {
  label: string;
  options: IconOptions<Value>;
  value: Value;
  selected?: boolean;
  disabled?: boolean;
  menuWidth?: number;
  onSelect: (value: Value) => void;
}) {
  const current =
    options.find((option) => option.value === value) ?? options[0];
  const Icon = current.icon;

  return (
    <BaseToolGroup
      label={current.label}
      menuLabel={`Меню: ${label}`}
      icon={<Icon {...iconProps} />}
      selected={selected}
      disabled={disabled}
      menuWidth={menuWidth}
      tooltip
      shortcut={current.shortcut}
      onSelect={() => onSelect(current.value)}
    >
      <MenuRadioGroup value={current.value} onValueChange={onSelect}>
        {options.map((option) => (
          <MenuRadioItem
            key={option.value}
            value={option.value}
            icon={<option.icon {...iconProps} />}
            shortcut={option.shortcut}
          >
            {option.label}
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    </BaseToolGroup>
  );
}

function useLastSelected(options: IconOptions<Tool>, tool: Tool): Tool {
  const active = options.find((option) => option.value === tool)?.value;
  const [last, setLast] = useState(options[0].value);
  if (active !== undefined && active !== last) {
    setLast(active);
  }
  return active ?? last;
}
