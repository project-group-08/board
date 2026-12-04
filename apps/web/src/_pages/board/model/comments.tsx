"use client";

import type { Vec2 } from "apeiro";
import { createContext, use, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";

import type { CommentAnchor } from "./comment-anchor";
import { currentAuthor } from "./current-author";

export type CommentMessage = {
  id: string;
  author: string;
  authorFallback: string;
  text: string;
  createdAt: Date;
};

export type CommentThread = {
  id: string;
  at: Vec2;
  anchor: CommentAnchor | null;
  resolved: boolean;
  messages: readonly CommentMessage[];
};

type CommentsState = {
  threads: readonly CommentThread[];
  create: (at: Vec2, anchor: CommentAnchor | null, text: string) => string;
  reply: (threadId: string, text: string) => void;
  resolve: (threadId: string) => void;
  move: (threadId: string, at: Vec2, anchor: CommentAnchor | null) => void;
};

function message(text: string): CommentMessage {
  return {
    id: crypto.randomUUID(),
    ...currentAuthor,
    text,
    createdAt: new Date(),
  };
}

export function createCommentsStore(): StoreApi<CommentsState> {
  return createStore<CommentsState>()((set) => ({
    threads: [],
    create: (at, anchor, text) => {
      const id = crypto.randomUUID();
      set((state) => ({
        threads: [
          ...state.threads,
          { id, at, anchor, resolved: false, messages: [message(text)] },
        ],
      }));
      return id;
    },
    reply: (threadId, text) =>
      set((state) => ({
        threads: state.threads.map((thread) =>
          thread.id === threadId
            ? { ...thread, messages: [...thread.messages, message(text)] }
            : thread,
        ),
      })),
    move: (threadId, at, anchor) =>
      set((state) => ({
        threads: state.threads.map((thread) =>
          thread.id === threadId ? { ...thread, at, anchor } : thread,
        ),
      })),
    resolve: (threadId) =>
      set((state) => ({
        threads: state.threads.map((thread) =>
          thread.id === threadId ? { ...thread, resolved: true } : thread,
        ),
      })),
  }));
}

const CommentsContext = createContext<StoreApi<CommentsState> | null>(null);

export function CommentsProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createCommentsStore);
  return <CommentsContext value={store}>{children}</CommentsContext>;
}

function useComments<T>(select: (state: CommentsState) => T): T {
  const store = use(CommentsContext);
  if (!store) throw new Error("Комментарии требуют CommentsProvider");
  return useStore(store, select);
}

const selectThreads = (state: CommentsState) => state.threads;

export function useCommentThreads() {
  return useComments(selectThreads);
}

export function useCreateComment() {
  return useComments((state) => state.create);
}

export function useReplyComment() {
  return useComments((state) => state.reply);
}

export function useResolveComment() {
  return useComments((state) => state.resolve);
}

export function useMoveComment() {
  return useComments((state) => state.move);
}
