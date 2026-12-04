"use client";

import type { Vec2 } from "apeiro";
import { createContext, use, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";

export type PresenceRole = "owner" | "editor" | "viewer";

export type PresencePeer = {
  id: string;
  name: string;
  fallback: string;
  role: PresenceRole;
  color: string;
  isCurrentUser: boolean;
};

export type PresenceState = {
  peers: readonly PresencePeer[];
  cursors: Readonly<Record<string, Vec2>>;
};

export const fakePresence: PresenceState = {
  peers: [
    {
      id: "me",
      name: "Никита",
      fallback: "Н",
      role: "owner",
      color: "var(--color-accent)",
      isCurrentUser: true,
    },
    {
      id: "andrey",
      name: "Андрей",
      fallback: "А",
      role: "editor",
      color: "var(--color-foreground)",
      isCurrentUser: false,
    },
    {
      id: "katya",
      name: "Екатерина",
      fallback: "Е",
      role: "editor",
      color: "var(--color-success)",
      isCurrentUser: false,
    },
  ],
  cursors: {
    andrey: { x: 640, y: 120 },
    katya: { x: 420, y: 360 },
  },
};

export function createPresenceStore(
  initial: PresenceState = fakePresence,
): StoreApi<PresenceState> {
  return createStore<PresenceState>()(() => initial);
}

const PresenceContext = createContext<StoreApi<PresenceState> | null>(null);

export function PresenceProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createPresenceStore());
  return <PresenceContext value={store}>{children}</PresenceContext>;
}

function usePresenceStore() {
  const store = use(PresenceContext);
  if (!store) throw new Error("Присутствие требует PresenceProvider");
  return store;
}

export function usePresencePeers(): readonly PresencePeer[] {
  return useStore(usePresenceStore(), (state) => state.peers);
}

export function useReadCursor(): (id: string) => Vec2 | null {
  const store = usePresenceStore();
  return (id) => store.getState().cursors[id] ?? null;
}
