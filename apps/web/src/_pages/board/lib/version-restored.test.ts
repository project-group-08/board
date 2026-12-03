import { describe, expect, it } from "vitest";

import { versionRestoredMessage } from "./version-restored";

const now = new Date(2026, 11, 1, 12, 0);
const createdAt = new Date(2026, 10, 8, 14, 20);
const plain = (text: string) => text.replace(/\s/g, " ");

describe("versionRestoredMessage", () => {
  it("своё восстановление: дата версии и где прежнее состояние", () => {
    const message = versionRestoredMessage(createdAt, null, now);

    expect(plain(message.title)).toBe("Восстановлена версия от 8 ноября");
    expect(plain(message.description)).toBe(
      "Прежнее состояние доски сохранено в истории",
    );
  });

  it("чужое восстановление называет автора и успокаивает насчёт своих правок", () => {
    const message = versionRestoredMessage(createdAt, "Никита", now);

    expect(plain(message.title)).toBe("Восстановлена версия от 8 ноября");
    expect(plain(message.description)).toBe(
      "Автор: Никита. Ваши последние правки сохранены в истории",
    );
  });
});
