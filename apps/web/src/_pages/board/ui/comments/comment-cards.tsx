"use client";

import type { Vec2 } from "apeiro";
import { ArrowUp, CircleCheck } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import { Avatar } from "@/shared/ui/avatar";
import { IconButton } from "@/shared/ui/icon-button";
import { Input } from "@/shared/ui/input";
import { Tooltip } from "@/shared/ui/tooltip";

import { formatCommentTime } from "../../lib/format-version-date";
import type { CommentThread } from "../../model/comments";
import { PIN_SIZE } from "./comment-pin";

const CARD_WIDTH = 288;
const GAP = 4;
const MARGIN = 16;

function CommentCard({
  pin,
  label,
  compact = false,
  children,
}: {
  pin: Vec2;
  label: string;
  compact?: boolean;
  children: ReactNode;
}) {
  const fitsRight =
    pin.x + PIN_SIZE + GAP + CARD_WIDTH + MARGIN <= window.innerWidth;
  const left = fitsRight
    ? pin.x + PIN_SIZE + GAP
    : Math.max(MARGIN, pin.x - GAP - CARD_WIDTH);
  const top = Math.max(MARGIN, pin.y - PIN_SIZE);

  return (
    <section
      data-comment-keep=""
      aria-label={label}
      className={`border-border bg-background text-foreground pointer-events-auto absolute box-border flex max-h-[calc(100%-32px)] w-[288px] flex-col gap-[var(--space-16)] overflow-y-auto rounded-[var(--radius-md)] border shadow-[var(--shadow-floating)] ${compact ? "p-[1px]" : "p-[15px]"}`}
      style={{ left, top }}
    >
      {children}
    </section>
  );
}

function useFocusOnMount() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return ref;
}

function MessageForm({
  label,
  placeholder,
  focusOnMount = false,
  borderless = false,
  onSubmit,
}: {
  label: string;
  placeholder: string;
  focusOnMount?: boolean;
  borderless?: boolean;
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
    <form onSubmit={submit} className="relative flex">
      <Input
        ref={focusOnMount ? focusRef : undefined}
        aria-label={label}
        placeholder={placeholder}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className={`pr-[40px] ${borderless ? "h-[38px] border-transparent hover:not-disabled:not-focus:border-transparent focus:border-transparent focus:shadow-none" : ""}`}
        onKeyDown={(event) => {
          if (event.key !== "Escape") event.stopPropagation();
        }}
      />
      <IconButton
        type="submit"
        aria-label="Отправить"
        disabled={!canSubmit}
        className="bg-accent-solid text-accent-foreground hover:not-disabled:bg-accent-hover disabled:bg-muted disabled:text-muted-foreground absolute top-1/2 right-[4px] size-[28px] -translate-y-1/2 rounded-full disabled:opacity-100"
      >
        <ArrowUp strokeWidth={2} />
      </IconButton>
    </form>
  );
}

export function CommentComposer({
  pin,
  onSubmit,
}: {
  pin: Vec2;
  onSubmit: (text: string) => void;
}) {
  return (
    <CommentCard pin={pin} label="Новый комментарий" compact>
      <MessageForm
        label="Текст комментария"
        placeholder="Добавьте комментарий"
        focusOnMount
        borderless
        onSubmit={onSubmit}
      />
    </CommentCard>
  );
}

export function CommentThreadCard({
  pin,
  thread,
  onReply,
  onResolve,
}: {
  pin: Vec2;
  thread: CommentThread;
  onReply: (text: string) => void;
  onResolve: () => void;
}) {
  return (
    <CommentCard pin={pin} label="Комментарий">
      <header className="flex items-center">
        <h2 className="min-w-0 flex-1 [font:var(--type-label)]">Комментарий</h2>
        <Tooltip label="Отметить решённым">
          <IconButton
            aria-label="Отметить решённым"
            className="text-foreground hover:not-disabled:bg-muted"
            onClick={onResolve}
          >
            <CircleCheck strokeWidth={1.5} />
          </IconButton>
        </Tooltip>
      </header>
      <ol className="flex list-none flex-col gap-[var(--space-16)] p-0">
        {thread.messages.map((message) => (
          <li key={message.id} className="flex gap-[var(--space-8)]">
            <span aria-hidden="true" className="flex shrink-0">
              <Avatar name={message.author} fallback={message.authorFallback} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-[var(--space-4)]">
              <p className="flex flex-wrap items-center gap-x-[var(--space-8)]">
                <span className="[font:var(--type-label)]">
                  {message.author}
                </span>
                <time
                  dateTime={message.createdAt.toISOString()}
                  className="text-muted-foreground [font:var(--type-caption)]"
                >
                  {formatCommentTime(message.createdAt)}
                </time>
              </p>
              <p className="[overflow-wrap:anywhere] whitespace-pre-wrap [font:var(--type-body-s)]">
                {message.text}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <MessageForm label="Ответ" placeholder="Ответить" onSubmit={onReply} />
    </CommentCard>
  );
}
