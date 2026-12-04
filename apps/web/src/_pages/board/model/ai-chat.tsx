"use client";

import type { BoardEditor, BoardElement, Box } from "apeiro";
import { useBoard } from "apeiro/react";
import { createContext, use, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";

import { requestAi, type AiRequester } from "../api/ai";
import { unionBoxes } from "../lib/box";

export type AiMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

export type AiStatus = "idle" | "loading" | "error";

type AiQuestion = { prompt: string; elementIds: readonly string[] };

export type AiChatState = {
  open: boolean;
  messages: readonly AiMessage[];
  status: AiStatus;
  last: AiQuestion | null;
  used: number;
  limit: number;
  toggle: () => void;
  close: () => void;
  start: (question: AiQuestion, retry?: boolean) => void;
  succeed: (text: string) => void;
  fail: () => void;
};

const DAILY_LIMIT = 20;

export function createAiChatStore(): StoreApi<AiChatState> {
  return createStore<AiChatState>()((set) => ({
    open: false,
    messages: [],
    status: "idle",
    last: null,
    used: 0,
    limit: DAILY_LIMIT,

    toggle: () => set((state) => ({ open: !state.open })),
    close: () => set({ open: false }),
    start: (question, retry = false) =>
      set((state) => ({
        open: true,
        status: "loading",
        last: question,
        messages: retry
          ? state.messages
          : [...state.messages, message("user", question.prompt)],
      })),
    succeed: (text) =>
      set((state) => ({
        status: "idle",
        used: state.used + 1,
        messages: [...state.messages, message("assistant", text)],
      })),
    fail: () => set({ status: "error" }),
  }));
}

function message(role: AiMessage["role"], text: string): AiMessage {
  return { id: crypto.randomUUID(), role, text };
}

type AiChatContextValue = {
  store: StoreApi<AiChatState>;
  request: AiRequester;
};

const AiChatContext = createContext<AiChatContextValue | null>(null);

export function AiChatProvider({
  request = requestAi,
  children,
}: {
  request?: AiRequester;
  children: ReactNode;
}) {
  const [store] = useState(createAiChatStore);
  return <AiChatContext value={{ store, request }}>{children}</AiChatContext>;
}

function useAiChatContext() {
  const context = use(AiChatContext);
  if (!context) throw new Error("Чат с ИИ требует AiChatProvider");
  return context;
}

export function useAiChat<T>(select: (state: AiChatState) => T): T {
  return useStore(useAiChatContext().store, select);
}

export function limitReached(state: Pick<AiChatState, "used" | "limit">) {
  return state.used >= state.limit;
}

export function useAskAi() {
  const board = useBoard();
  const { store, request } = useAiChatContext();

  return async (prompt: string, options: { retry?: boolean } = {}) => {
    const state = store.getState();
    if (state.status === "loading" || limitReached(state)) return;
    const question =
      options.retry && state.last
        ? state.last
        : { prompt, elementIds: [...board.selection.ids] };
    state.start(question, options.retry);
    try {
      const elements = context(board, question.elementIds);
      const reply = await request({
        prompt: question.prompt,
        elements,
        near: nearBox(board, elements),
      });
      if (reply.draft) board.preview.show(reply.draft);
      store.getState().succeed(reply.text);
    } catch {
      store.getState().fail();
    }
  };
}

function context(board: BoardEditor, ids: readonly string[]) {
  const all = board.elements.getAll();
  if (ids.length === 0) return all;
  const selected = new Set(ids);
  return all.filter(({ id }) => selected.has(id));
}

function nearBox(board: BoardEditor, elements: readonly BoardElement[]): Box {
  const box = unionBoxes(
    elements.flatMap(({ id }) => board.scene.getBounds(id) ?? []),
  );
  if (box) return box;
  const { x, y } = board.camera.center();
  return { minX: x, minY: y, maxX: x, maxY: y };
}
