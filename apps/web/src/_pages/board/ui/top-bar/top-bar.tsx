"use client";

import { ArrowLeft, EllipsisVertical, History, ImageDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { IconButton } from "@/shared/ui/icon-button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/shared/ui/menu";
import { Tooltip } from "@/shared/ui/tooltip";

import { iconProps, menuIconProps } from "../../config/icons";

export function TopBar({
  title,
  onRename,
  onHistoryToggle,
  onExport,
  share,
  presence,
  status,
}: {
  title: string;
  onRename?: (title: string) => void;
  onHistoryToggle: () => void;
  onExport: () => void;
  share: ReactNode;
  presence?: ReactNode;
  status?: ReactNode;
}) {
  return (
    <>
      <div className="absolute top-[var(--space-16)] left-[var(--space-16)] flex max-w-[calc(50%-var(--space-16))] items-center gap-[8px]">
        <BoardBar
          title={title}
          onRename={onRename}
          menu={<BoardMenu onHistoryToggle={onHistoryToggle} />}
        />
        <div className="border-border bg-background box-border flex shrink-0 rounded-[var(--radius-md)] border p-[3px]">
          <Tooltip label="Экспорт в изображение" side="bottom">
            <IconButton
              aria-label="Экспорт в изображение"
              className="text-foreground hover:not-disabled:bg-muted size-[36px]"
              onClick={onExport}
            >
              <ImageDown strokeWidth={1.5} />
            </IconButton>
          </Tooltip>
        </div>
        {status}
      </div>
      <div className="absolute top-[var(--space-16)] right-[var(--space-16)] flex items-center gap-[8px]">
        {presence}
        {share}
      </div>
    </>
  );
}

function BoardBar({
  title,
  onRename,
  menu,
}: {
  title: string;
  onRename?: (title: string) => void;
  menu: ReactNode;
}) {
  return (
    <nav
      aria-label="Доска"
      className="border-border bg-background text-foreground box-border flex min-w-0 items-center gap-[4px] rounded-[var(--radius-md)] border p-[3px]"
    >
      <Tooltip label="Ко всем доскам" side="bottom">
        <Link
          href="/"
          aria-label="Ко всем доскам"
          className="text-foreground hover:bg-muted inline-flex size-[36px] shrink-0 items-center justify-center rounded-[var(--radius-sm)] focus-visible:shadow-[var(--shadow-focus)] focus-visible:outline-2 focus-visible:outline-transparent"
        >
          <ArrowLeft aria-hidden="true" {...iconProps} />
        </Link>
      </Tooltip>
      <h1 className="flex min-w-0 [font:var(--type-label)]">
        {onRename ? (
          <BoardTitle title={title} onRename={onRename} />
        ) : (
          <span className="min-w-0 truncate px-[8px] leading-[36px]">
            {title}
          </span>
        )}
      </h1>
      {menu}
    </nav>
  );
}

function BoardMenu({ onHistoryToggle }: { onHistoryToggle: () => void }) {
  return (
    <Menu>
      <Tooltip label="Меню доски" side="bottom">
        <MenuTrigger
          render={
            <IconButton
              aria-label="Меню доски"
              className="text-foreground hover:not-disabled:bg-muted data-[popup-open]:bg-muted size-[36px] shrink-0"
            >
              <EllipsisVertical {...iconProps} />
            </IconButton>
          }
        />
      </Tooltip>
      <MenuContent sideOffset={8} className="w-[220px]">
        <MenuItem
          icon={<History {...menuIconProps} />}
          onClick={onHistoryToggle}
        >
          История
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

function BoardTitle({
  title,
  onRename,
}: {
  title: string;
  onRename: (title: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);

  if (draft === null) {
    return (
      <Tooltip label="Переименовать" side="bottom">
        <button
          type="button"
          className="hover:bg-muted h-[36px] min-w-0 cursor-text truncate rounded-[var(--radius-sm)] border-0 bg-transparent px-[8px] py-0 text-left text-inherit [font:inherit] focus-visible:shadow-[var(--shadow-focus)] focus-visible:outline-2 focus-visible:outline-transparent"
          onClick={() => setDraft(title)}
        >
          {title}
        </button>
      </Tooltip>
    );
  }

  return (
    <TitleInput
      value={draft}
      onChange={setDraft}
      onDone={(save) => {
        setDraft(null);
        const next = draft.trim();
        if (save && next && next !== title) onRename(next);
      }}
    />
  );
}

function TitleInput({
  value,
  onChange,
  onDone,
}: {
  value: string;
  onChange: (value: string) => void;
  onDone: (save: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  const finish = (save: boolean) => {
    if (done.current) return;
    done.current = true;
    onDone(save);
  };

  return (
    <span className="inline-grid min-w-0">
      <span
        aria-hidden="true"
        className="invisible col-start-1 row-start-1 overflow-hidden border border-transparent px-[7px] whitespace-pre"
      >
        {value || " "}
      </span>
      <input
        ref={ref}
        aria-label="Название доски"
        value={value}
        size={1}
        className="border-accent bg-background text-foreground col-start-1 row-start-1 h-[36px] w-full min-w-0 rounded-[var(--radius-sm)] border px-[7px] py-0 outline-none [font:inherit]"
        onChange={(event) => onChange(event.target.value)}
        onBlur={() => finish(true)}
        onKeyDown={(event) => {
          if (event.key === "Enter") finish(true);
          if (event.key === "Escape") finish(false);
          event.stopPropagation();
        }}
      />
    </span>
  );
}
