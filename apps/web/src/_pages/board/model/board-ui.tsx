"use client";

import type { Vec2 } from "apeiro";
import { createContext, use, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";

export type BoardUiState = {
  historyOpen: boolean;
  previewVersionId: string | null;
  restoreOpen: boolean;
  shareOpen: boolean;
  exportOpen: boolean;
  exportAreaActive: boolean;
  commentDraft: Vec2 | null;
  openThreadId: string | null;

  toggleHistory: () => void;
  closeHistory: () => void;
  previewVersion: (id: string | null) => void;
  setRestoreOpen: (open: boolean) => void;
  setShareOpen: (open: boolean) => void;
  setExportOpen: (open: boolean) => void;
  startExportArea: () => void;
  stopExportArea: () => void;
  startComment: (at: Vec2) => void;
  openThread: (id: string) => void;
  closeComment: () => void;
};

const historyClosed = {
  historyOpen: false,
  previewVersionId: null,
  restoreOpen: false,
} as const;

export function createBoardUiStore(): StoreApi<BoardUiState> {
  return createStore<BoardUiState>()((set) => ({
    historyOpen: false,
    previewVersionId: null,
    restoreOpen: false,
    shareOpen: false,
    exportOpen: false,
    exportAreaActive: false,
    commentDraft: null,
    openThreadId: null,

    toggleHistory: () =>
      set((state) =>
        state.historyOpen ? historyClosed : { historyOpen: true },
      ),
    closeHistory: () => set(historyClosed),
    previewVersion: (id) =>
      set({ previewVersionId: id, ...(id === null && { restoreOpen: false }) }),
    setRestoreOpen: (open) => set({ restoreOpen: open }),
    setShareOpen: (open) => set({ shareOpen: open }),
    setExportOpen: (open) =>
      set({ exportOpen: open, ...(open && { shareOpen: false }) }),
    startExportArea: () =>
      set({ exportAreaActive: true, exportOpen: false, shareOpen: false }),
    stopExportArea: () => set({ exportAreaActive: false }),
    startComment: (at) => set({ commentDraft: at, openThreadId: null }),
    openThread: (id) => set({ openThreadId: id, commentDraft: null }),
    closeComment: () => set({ commentDraft: null, openThreadId: null }),
  }));
}

const BoardUiContext = createContext<StoreApi<BoardUiState> | null>(null);

export function BoardUiProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createBoardUiStore);
  return <BoardUiContext value={store}>{children}</BoardUiContext>;
}

export function useBoardUi<T>(select: (state: BoardUiState) => T): T {
  const store = use(BoardUiContext);
  if (!store) throw new Error("useBoardUi требует BoardUiProvider");
  return useStore(store, select);
}
