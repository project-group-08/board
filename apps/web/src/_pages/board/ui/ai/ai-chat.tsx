"use client";

import { useBoard, usePreview } from "apeiro/react";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AiChatMessage, AiChatStatus } from "@/shared/ui/ai-chat-panel";
import { Button } from "@/shared/ui/button";
import { IconButton } from "@/shared/ui/icon-button";

import { quickPrompts } from "../../config/ai";
import { useDismiss } from "../../lib/use-dismiss";
import { limitReached, useAiChat, useAskAi } from "../../model/ai-chat";
import { PromptInput } from "./prompt-input";

export function AiChat() {
  const open = useAiChat((state) => state.open);
  if (!open) return null;
  return <AiChatView />;
}

function AiChatView() {
  const board = useBoard();
  const draft = usePreview();
  const messages = useAiChat((state) => state.messages);
  const status = useAiChat((state) => state.status);
  const used = useAiChat((state) => state.used);
  const limit = useAiChat((state) => state.limit);
  const close = useAiChat((state) => state.close);
  useDismiss(true, close, "data-ai-keep");
  const ask = useAskAi();
  const [value, setValue] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const updateScrollbar = () => {
    const element = scroller.current;
    if (!element) return;
    element.style.setProperty(
      "--scrollbar",
      `${element.offsetWidth - element.clientWidth}px`,
    );
  };

  const exhausted = limitReached({ used, limit });
  const idle = status === "idle" && draft === null && !exhausted;

  useEffect(() => {
    end.current?.scrollIntoView?.({ block: "end" });
    updateScrollbar();
  }, [messages.length, status, draft]);

  const send = () => {
    const prompt = value.trim();
    if (!prompt) return;
    setValue("");
    void ask(prompt);
  };

  return (
    <section
      aria-label="Чат с ИИ"
      data-ai-keep=""
      className="border-border bg-background text-foreground absolute right-0 bottom-[calc(100%+12px)] left-0 z-10 box-border flex max-h-[min(560px,calc(100dvh-160px))] flex-col rounded-[var(--radius-lg)] border shadow-[var(--shadow-floating)]"
    >
      <header className="flex shrink-0 justify-end px-[8px] pt-[8px]">
        <IconButton aria-label="Закрыть" onClick={close}>
          <X strokeWidth={1.5} />
        </IconButton>
      </header>
      <div
        ref={scroller}
        data-testid="ai-chat-scroll"
        className="min-h-0 flex-1 overflow-y-auto [mask-image:linear-gradient(to_bottom,transparent,rgb(0_0_0/.15)_5px,rgb(0_0_0/.45)_10px,rgb(0_0_0/.8)_15px,#000_20px,#000_calc(100%-24px),rgb(0_0_0/.8)_calc(100%-18px),rgb(0_0_0/.45)_calc(100%-12px),rgb(0_0_0/.15)_calc(100%-6px),transparent),linear-gradient(#000,#000)] [mask-size:100%_100%,var(--scrollbar,0px)_100%] [mask-position:0_0,100%_0] [mask-repeat:no-repeat] px-[16px] pt-[20px] pb-[24px] [overflow-wrap:anywhere] [&::-webkit-scrollbar]:w-[6px] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[var(--color-border)] [&::-webkit-scrollbar-track]:mt-[20px] [&::-webkit-scrollbar-track]:mb-[24px] [&::-webkit-scrollbar-track]:bg-transparent"
      >
        <div className="flex min-w-0 flex-col gap-[16px]">
          {messages.length === 0 && (
            <p className="text-muted-foreground [font:var(--type-body-s)]">
              {
                "ИИ строит схему по описанию, группирует идеи и дополняет то, что уже есть на доске"
              }
            </p>
          )}
          <div aria-live="polite" className="flex min-w-0 flex-col gap-[16px]">
            {messages.map((message) => (
              <AiChatMessage key={message.id} variant={message.role}>
                {message.text}
              </AiChatMessage>
            ))}
            {status === "loading" && (
              <AiChatStatus variant="loading">Готовлю черновик</AiChatStatus>
            )}
            {status === "error" && (
              <div className="flex flex-col items-start gap-[12px]">
                <AiChatStatus variant="error">
                  {"Не удалось получить ответ"}
                </AiChatStatus>
                <Button
                  variant="outline"
                  size="small"
                  onClick={() => void ask("", { retry: true })}
                >
                  Повторить
                </Button>
              </div>
            )}
            {status === "idle" && draft !== null && (
              <div className="flex flex-wrap gap-[8px]">
                <Button
                  variant="accent"
                  size="small"
                  onClick={() => board.preview.apply()}
                >
                  Применить
                </Button>
                <Button
                  variant="outline"
                  size="small"
                  onClick={() => board.preview.discard()}
                >
                  Отменить
                </Button>
              </div>
            )}
            {exhausted && (
              <AiChatStatus variant="notice">
                {"Запросы к ИИ на сегодня закончились. Новые появятся завтра"}
              </AiChatStatus>
            )}
          </div>
          {idle && (
            <div className="flex flex-wrap gap-[8px]">
              {quickPrompts.map((prompt) => (
                <Button
                  key={prompt}
                  variant="outline"
                  size="extra-small"
                  className="h-auto min-h-[28px] max-w-full py-[3px] [overflow-wrap:anywhere] whitespace-normal"
                  onClick={() => void ask(prompt)}
                >
                  {prompt}
                </Button>
              ))}
            </div>
          )}
          <div ref={end} />
        </div>
      </div>
      <PromptInput
        value={value}
        placeholder={
          exhausted ? "Запросы закончились" : "Что придумаем на этой доске?"
        }
        inputDisabled={exhausted}
        sendDisabled={status === "loading" || exhausted}
        onValueChange={setValue}
        onSend={send}
      />
    </section>
  );
}
