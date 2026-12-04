import { describe, expect, it } from "vitest";

import { exportFileName } from "./export-file-name";

describe("exportFileName", () => {
  it("берёт название доски и убирает запрещённые символы", () => {
    expect(exportFileName("Мозговой штурм: онбординг")).toBe(
      "Мозговой штурм онбординг.png",
    );
    expect(exportFileName("a/b\\c\td")).toBe("a b c d.png");
  });

  it("подставляет имя, если от названия ничего не осталось", () => {
    expect(exportFileName(" ?* ")).toBe("Доска.png");
  });
});
