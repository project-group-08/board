import type { BoardElement } from "apeiro";
import { describe, expect, it } from "vitest";

import { createActivityStore, summarizeChange } from "./activity";

const element = (id: string, type: string) => ({ id, type }) as BoardElement;
const none = () => undefined;

describe("summarizeChange", () => {
  it("называет добавленный элемент по типу", () => {
    expect(
      summarizeChange(
        { added: [element("a", "sticky")], updated: [], removed: [] },
        none,
      ),
    ).toEqual({ verb: "added", elementIds: ["a"], summary: "добавили стикер" });
  });

  it("считает несколько элементов с правильным окончанием", () => {
    const updated = ["a", "b", "c"].map((id) => element(id, "rect"));
    expect(
      summarizeChange({ added: [], updated, removed: [] }, none)?.summary,
    ).toBe("изменили 3 элемента");
    const many = ["a", "b", "c", "d", "e"].map((id) => element(id, "rect"));
    expect(
      summarizeChange({ added: [], updated: many, removed: [] }, none)?.summary,
    ).toBe("изменили 5 элементов");
  });

  it("удалённый элемент называет по запомненному типу", () => {
    expect(
      summarizeChange({ added: [], updated: [], removed: ["a"] }, (id) =>
        id === "a" ? "connector" : undefined,
      ),
    ).toEqual({
      verb: "removed",
      elementIds: ["a"],
      summary: "удалили стрелку",
    });
  });

  it("добавление важнее перестроенных стрелок рядом", () => {
    expect(
      summarizeChange(
        {
          added: [element("a", "ellipse")],
          updated: [element("c", "connector")],
          removed: [],
        },
        none,
      )?.summary,
    ).toBe("добавили эллипс");
  });

  it("без изменений записи нет", () => {
    expect(
      summarizeChange({ added: [], updated: [], removed: [] }, none),
    ).toBeNull();
  });
});

describe("createActivityStore", () => {
  const edit = { verb: "updated" as const, elementIds: ["a"], summary: "x" };

  it("новые записи сверху, повтор той же правки в течение минуты склеивается", () => {
    const store = createActivityStore();
    store.getState().record(edit, new Date(2026, 0, 1, 10, 0, 0));
    store.getState().record(edit, new Date(2026, 0, 1, 10, 0, 30));

    expect(store.getState().entries).toHaveLength(1);
    expect(store.getState().entries[0]?.at).toEqual(
      new Date(2026, 0, 1, 10, 0, 30),
    );

    store.getState().record(edit, new Date(2026, 0, 1, 10, 5, 0));
    store
      .getState()
      .record(
        { ...edit, verb: "removed", summary: "y" },
        new Date(2026, 0, 1, 10, 6, 0),
      );

    expect(store.getState().entries.map(({ summary }) => summary)).toEqual([
      "y",
      "x",
      "x",
    ]);
  });
});
