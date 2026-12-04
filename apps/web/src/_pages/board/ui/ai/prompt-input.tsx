"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent } from "react";

import { IconButton } from "@/shared/ui/icon-button";

export function PromptInput({
  value,
  placeholder,
  inputDisabled,
  sendDisabled,
  onValueChange,
  onSend,
}: {
  value: string;
  placeholder: string;
  inputDisabled: boolean;
  sendDisabled: boolean;
  onValueChange: (value: string) => void;
  onSend: () => void;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  const composing = useRef(false);

  useEffect(() => {
    input.current?.focus();
  }, []);

  useLayoutEffect(() => {
    const element = input.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight + element.offsetHeight - element.clientHeight}px`;
  }, [value]);

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key !== "Enter" ||
      event.shiftKey ||
      event.nativeEvent.isComposing ||
      composing.current ||
      event.nativeEvent.keyCode === 229
    )
      return;
    event.preventDefault();
    if (!sendDisabled && !inputDisabled) onSend();
  };

  return (
    <div className="flex shrink-0 items-end gap-[8px] px-[12px] pb-[12px]">
      <textarea
        ref={input}
        aria-label="Задача для ИИ"
        placeholder={placeholder}
        rows={1}
        value={value}
        disabled={inputDisabled}
        onChange={(event) => onValueChange(event.target.value)}
        onCompositionStart={() => {
          composing.current = true;
        }}
        onCompositionEnd={() => {
          composing.current = false;
        }}
        onKeyDown={handleKeyDown}
        className="placeholder:text-muted-foreground border-border focus-visible:border-accent box-border h-[36px] max-h-[116px] min-h-[36px] min-w-0 flex-1 resize-none overflow-y-auto rounded-[var(--radius-sm)] border bg-transparent px-[11px] py-[7px] [font:var(--type-body-s)] focus-visible:shadow-[var(--shadow-focus)] focus-visible:outline-2 focus-visible:outline-transparent disabled:cursor-not-allowed disabled:opacity-50"
      />
      <IconButton
        aria-label="Отправить"
        onClick={onSend}
        disabled={sendDisabled}
        className="bg-accent-solid text-accent-foreground hover:not-disabled:bg-accent-hover size-[36px] shrink-0 rounded-[var(--radius-md)]"
      >
        <ArrowUp strokeWidth={1.5} />
      </IconButton>
    </div>
  );
}
