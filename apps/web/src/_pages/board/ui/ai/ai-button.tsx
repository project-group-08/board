"use client";

import { LoaderCircle, Sparkles } from "lucide-react";

import { IconButton } from "@/shared/ui/icon-button";
import { Tooltip } from "@/shared/ui/tooltip";

import { useAiChat } from "../../model/ai-chat";
import { useReadOnly } from "../../model/read-only";

export function AiButton() {
  const readOnly = useReadOnly();
  const open = useAiChat((state) => state.open);
  const loading = useAiChat((state) => state.status === "loading");
  const toggle = useAiChat((state) => state.toggle);

  if (readOnly) return null;

  const Icon = loading ? LoaderCircle : Sparkles;

  return (
    <div className="border-border bg-background box-border flex shrink-0 rounded-[var(--radius-md)] border p-[3px]">
      <Tooltip label="Чат с ИИ">
        <IconButton
          aria-label="Чат с ИИ"
          aria-expanded={open}
          aria-busy={loading || undefined}
          data-ai-keep=""
          className={
            open
              ? "bg-accent-solid text-accent-foreground hover:not-disabled:bg-accent-hover size-[36px]"
              : "text-foreground hover:not-disabled:bg-muted size-[36px]"
          }
          onClick={toggle}
        >
          <Icon
            strokeWidth={1.5}
            className={
              loading ? "animate-spin motion-reduce:animate-none" : undefined
            }
          />
        </IconButton>
      </Tooltip>
    </div>
  );
}
