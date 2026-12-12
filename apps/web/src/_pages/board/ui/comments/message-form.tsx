"use client";

import type { CommentMessage } from "@tabula/contracts/http/comments";
import { ArrowUp, X } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from "react";

import { Button } from "@/shared/ui/button";
import { IconButton } from "@/shared/ui/icon-button";
import { Input } from "@/shared/ui/input";

function useFocusOnMount() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return ref;
}

export function MessageForm({
  label,
  placeholder,
  focusOnMount = false,
  borderless = false,
  inputRef,
  quote,
  onCancelQuote,
  onSubmit,
}: {
  label: string;
  placeholder: string;
  focusOnMount?: boolean;
  borderless?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
  quote?: CommentMessage;
  onCancelQuote?: () => void;
  onSubmit: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const focusRef = useFocusOnMount();
  const canSubmit = text.trim() !== "";

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;
    onSubmit(text.trim());
    setText("");
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-[var(--space-8)]">
      {quote && (
        <div className="flex items-start gap-[var(--space-4)]">
          <Quote message={quote} />
          <IconButton
            aria-label="Отменить ответ"
            onClick={() => {
              onCancelQuote?.();
              inputRef?.current?.focus();
            }}
            className="size-[24px] shrink-0"
          >
            <X strokeWidth={1.5} />
          </IconButton>
        </div>
      )}
      <div className="relative flex">
        <Input
          ref={focusOnMount ? focusRef : inputRef}
          aria-label={label}
          placeholder={placeholder}
          value={text}
          onChange={(event) => setText(event.target.value)}
          className={`pr-[40px] ${borderless ? "h-[38px] border-transparent hover:not-disabled:not-focus:border-transparent focus:border-transparent focus:shadow-none" : ""}`}
          onKeyDown={(event) => {
            // Escape сначала снимает цитату и только потом закрывает карточку.
            if (event.key === "Escape" && quote) {
              event.preventDefault();
              onCancelQuote?.();
            }
            if (event.key !== "Escape" || quote) event.stopPropagation();
          }}
        />
        <IconButton
          type="submit"
          aria-label="Отправить"
          disabled={!canSubmit}
          className="bg-accent-solid text-accent-foreground hover:not-disabled:bg-accent-hover disabled:bg-muted-foreground/50 absolute top-1/2 right-[4px] size-[28px] -translate-y-1/2 rounded-full disabled:opacity-100"
        >
          <ArrowUp strokeWidth={2} />
        </IconButton>
      </div>
    </form>
  );
}

// Цитата сообщения, на которое ответили: автор и начало текста.
export function Quote({ message }: { message: CommentMessage }) {
  return (
    <blockquote className="border-border text-muted-foreground min-w-0 flex-1 border-l-2 pl-[var(--space-8)]">
      <p className="text-foreground truncate font-medium [font:var(--type-caption)]">
        {message.author.name}
      </p>
      <p className="line-clamp-2 [overflow-wrap:anywhere] [font:var(--type-caption)]">
        {message.text}
      </p>
    </blockquote>
  );
}

// Правка своего сообщения прямо в карточке: Enter сохраняет, Escape отменяет.
export function EditForm({
  text,
  onSave,
  onCancel,
}: {
  text: string;
  onSave: (text: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(text);
  const field = useRef<HTMLInputElement>(null);
  const canSave = value.trim() !== "";

  useEffect(() => {
    const input = field.current;
    if (!input) return;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }, []);

  return (
    <form
      className="flex flex-col gap-[var(--space-8)]"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) onSave(value.trim());
      }}
    >
      <Input
        ref={field}
        aria-label="Текст сообщения"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          // Escape отменяет правку, а карточку не закрывает.
          if (event.key === "Escape") {
            event.preventDefault();
            onCancel();
          }
          event.stopPropagation();
        }}
      />
      <div className="flex justify-end gap-[var(--space-8)]">
        <Button variant="ghost" size="small" onClick={onCancel}>
          Отмена
        </Button>
        <Button variant="accent" size="small" type="submit" disabled={!canSave}>
          Сохранить
        </Button>
      </div>
    </form>
  );
}
