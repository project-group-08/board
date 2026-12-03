import { describe, expect, it } from "vitest";

import {
  formatCommentTime,
  formatVersionDate,
  formatVersionDay,
} from "./format-version-date";

const now = new Date(2026, 10, 9, 12, 0);

describe("formatVersionDate", () => {
  it("называет сегодня и вчера словами", () => {
    expect(formatVersionDate(new Date(2026, 10, 9, 10, 24), now)).toBe(
      "Сегодня, 10:24",
    );
    expect(formatVersionDate(new Date(2026, 10, 8, 18, 40), now)).toBe(
      "Вчера, 18:40",
    );
  });

  it("для прошлых дней пишет число и месяц, год только не текущий", () => {
    expect(formatVersionDate(new Date(2026, 10, 7, 9, 5), now)).toBe(
      "7 ноября, 09:05",
    );
    expect(formatVersionDate(new Date(2025, 11, 31, 23, 0), now)).toBe(
      "31 декабря 2025, 23:00",
    );
  });
});

describe("formatVersionDay", () => {
  it("даёт день без времени со строчной буквы", () => {
    expect(formatVersionDay(new Date(2026, 10, 9, 10, 0), now)).toBe("сегодня");
    expect(formatVersionDay(new Date(2026, 10, 2, 10, 0), now)).toBe(
      "2 ноября",
    );
  });
});

describe("formatCommentTime", () => {
  it("сегодня пишет только время, раньше — день и время", () => {
    expect(formatCommentTime(new Date(2026, 10, 9, 10, 12), now)).toBe("10:12");
    expect(formatCommentTime(new Date(2026, 10, 8, 10, 12), now)).toBe(
      "Вчера, 10:12",
    );
  });
});
