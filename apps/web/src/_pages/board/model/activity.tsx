"use client";

import type { BoardElement } from "apeiro";
import { useBoard, useBoardChange, type BoardChanges } from "apeiro/react";
import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";

import { currentAuthor } from "./current-author";

export type ActivityVerb = "added" | "updated" | "removed";

export type ActivityEntry = {
  id: string;
  verb: ActivityVerb;
  elementIds: readonly string[];
  summary: string;
  author: string;
  authorFallback: string;
  at: Date;
};

type ActivitySummary = Pick<ActivityEntry, "verb" | "elementIds" | "summary">;

const nouns: Record<string, string> = {
  sticky: "стикер",
  rect: "прямоугольник",
  ellipse: "эллипс",
  polygon: "многоугольник",
  text: "текст",
  image: "изображение",
  audio: "аудио",
  ink: "рисунок",
  connector: "стрелку",
};

const verbs: Record<ActivityVerb, string> = {
  added: "добавили",
  updated: "изменили",
  removed: "удалили",
};

const plural = new Intl.PluralRules("ru-RU");
const elementForms: Record<string, string> = {
  one: "элемент",
  few: "элемента",
  many: "элементов",
  other: "элемента",
};

function what(types: readonly (string | undefined)[]) {
  const [first] = types;
  if (types.length === 1) return (first && nouns[first]) ?? "элемент";
  return `${types.length} ${elementForms[plural.select(types.length)]}`;
}

type ActivityChanges = Pick<BoardChanges, "added" | "updated" | "removed">;

type MainChange = {
  verb: ActivityVerb;
  ids: string[];
  types: (string | undefined)[];
};

function mainChange(
  changes: ActivityChanges,
  typeOf: (id: string) => string | undefined,
): MainChange | null {
  const ofElements = (
    verb: ActivityVerb,
    elements: readonly BoardElement[],
  ) => ({
    verb,
    ids: elements.map(({ id }) => id),
    types: elements.map(({ type }) => type),
  });
  if (changes.added.length > 0) return ofElements("added", changes.added);
  if (changes.removed.length > 0)
    return {
      verb: "removed",
      ids: [...changes.removed],
      types: changes.removed.map(typeOf),
    };
  if (changes.updated.length > 0) return ofElements("updated", changes.updated);
  return null;
}

export function summarizeChange(
  changes: ActivityChanges,
  typeOf: (id: string) => string | undefined,
): ActivitySummary | null {
  const change = mainChange(changes, typeOf);
  if (!change) return null;
  return {
    verb: change.verb,
    elementIds: change.ids,
    summary: `${verbs[change.verb]} ${what(change.types)}`,
  };
}

const MERGE_WINDOW_MS = 60_000;

function sameElements(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((id, index) => id === b[index]);
}

type ActivityState = {
  entries: readonly ActivityEntry[];
  record: (summary: ActivitySummary, at?: Date) => void;
};

export function createActivityStore(): StoreApi<ActivityState> {
  return createStore<ActivityState>()((set) => ({
    entries: [],
    record: (summary, at = new Date()) =>
      set((state) => {
        const [last, ...rest] = state.entries;
        if (
          last &&
          last.verb === summary.verb &&
          sameElements(last.elementIds, summary.elementIds) &&
          at.getTime() - last.at.getTime() < MERGE_WINDOW_MS
        )
          return { entries: [{ ...last, at }, ...rest] };
        return {
          entries: [
            { id: crypto.randomUUID(), ...summary, ...currentAuthor, at },
            ...state.entries,
          ],
        };
      }),
  }));
}

const ActivityContext = createContext<StoreApi<ActivityState> | null>(null);

export function ActivityProvider({ children }: { children: ReactNode }) {
  const [store] = useState(createActivityStore);
  return <ActivityContext value={store}>{children}</ActivityContext>;
}

function useActivity<T>(select: (state: ActivityState) => T): T {
  const store = use(ActivityContext);
  if (!store) throw new Error("Лента активности требует ActivityProvider");
  return useStore(store, select);
}

export function useActivityEntries() {
  return useActivity((state) => state.entries);
}

export function useRecordActivity() {
  const board = useBoard();
  const record = useActivity((state) => state.record);
  const types = useRef(new Map<string, string>());

  useEffect(() => {
    types.current = typesOf(board.elements.getAll());
  }, [board]);

  useBoardChange((elements, changes) => {
    const known = types.current;
    if (changes.origin !== "load") {
      const summary = summarizeChange(changes, (id) => known.get(id));
      if (summary) record(summary);
    }
    types.current = typesOf(elements);
  });
}

function typesOf(elements: readonly BoardElement[]) {
  return new Map(elements.map(({ id, type }) => [id, type]));
}
