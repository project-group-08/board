import { describe, expect, it } from "vitest";

import { createCommentsStore } from "./comments";

describe("createCommentsStore", () => {
  it("создаёт обсуждение в точке с первым сообщением", () => {
    const store = createCommentsStore();

    const id = store.getState().create({ x: 10, y: 20 }, null, "Нужен кэш?");

    expect(store.getState().threads).toEqual([
      expect.objectContaining({
        id,
        at: { x: 10, y: 20 },
        anchor: null,
        resolved: false,
        messages: [expect.objectContaining({ text: "Нужен кэш?" })],
      }),
    ]);
  });

  it("добавляет ответ и отмечает обсуждение решённым", () => {
    const store = createCommentsStore();
    const id = store.getState().create({ x: 0, y: 0 }, null, "Вопрос");

    store.getState().reply(id, "Ответ");
    store.getState().resolve(id);

    const [thread] = store.getState().threads;
    expect(thread?.messages.map(({ text }) => text)).toEqual([
      "Вопрос",
      "Ответ",
    ]);
    expect(thread?.resolved).toBe(true);
  });
  it("переносит обсуждение в другую точку", () => {
    const store = createCommentsStore();
    const id = store.getState().create({ x: 0, y: 0 }, null, "Вопрос");

    const anchor = { elementId: "card", offset: { x: 4, y: 5 } };
    store.getState().move(id, { x: 40, y: 50 }, anchor);

    expect(store.getState().threads[0]).toMatchObject({
      at: { x: 40, y: 50 },
      anchor,
    });
  });
});
