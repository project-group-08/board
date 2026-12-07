import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Box } from "apeiro";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BoardUiProvider, useBoardUi } from "../../model/board-ui";
import { ExportArea } from "./export-area";
import { ExportDialog } from "./export-dialog";

const engine = vi.hoisted(() => ({
  selection: null as Box | null,
  exportImage: vi.fn<(options: object) => Promise<Blob>>(),
  toast: vi.fn<(options: object) => string>(),
  download: vi.fn<(blob: Blob, name: string) => void>(),
}));

const board = {
  selection: { bounds: () => engine.selection },
  camera: {
    x: 0,
    y: 0,
    zoom: 1,
    clientToWorld: (x: number, y: number) => ({ x, y }),
    worldToScreen: (point: { x: number; y: number }) => point,
  },
  exportImage: engine.exportImage,
};

vi.mock("apeiro/react", () => ({
  useBoard: () => board,
  useBoardState: (select: (editor: unknown) => unknown) => select(board),
}));
vi.mock("@/shared/ui/toast", () => ({
  useToast: () => ({ add: engine.toast }),
}));
vi.mock("../../lib/download", () => ({ download: engine.download }));

function OpenExport() {
  const open = useBoardUi((state) => state.setExportOpen);
  return (
    <button type="button" onClick={() => open(true)}>
      Экспорт
    </button>
  );
}

function setup() {
  const user = userEvent.setup();
  render(
    <BoardUiProvider>
      <OpenExport />
      <ExportDialog title="Ретро: итоги" />
      <ExportArea title="Ретро: итоги" />
    </BoardUiProvider>,
  );
  return user;
}

HTMLElement.prototype.setPointerCapture = () => undefined;

const image = new Blob(["png"], { type: "image/png" });

describe("Экспорт в изображение", () => {
  beforeEach(() => {
    engine.selection = null;
    engine.exportImage.mockResolvedValue(image);
  });

  it("скачивает всю доску в PNG с названием доски", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Экспорт" }));

    const dialog = within(
      screen.getByRole("dialog", { name: "Экспорт в изображение" }),
    );
    expect(dialog.getByRole("radio", { name: "Вся доска" })).toBeChecked();
    await user.click(dialog.getByRole("button", { name: "Скачать PNG" }));

    expect(engine.exportImage).toHaveBeenCalledWith({ scale: 2 });
    expect(engine.download).toHaveBeenCalledWith(image, "Ретро итоги.png");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("сообщает, если экспорт не удался", async () => {
    engine.exportImage.mockRejectedValue(new Error("no gpu"));
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Экспорт" }));

    await user.click(screen.getByRole("button", { name: "Скачать PNG" }));

    expect(engine.toast).toHaveBeenCalledWith({
      variant: "error",
      title: "Не удалось экспортировать доску",
    });
    expect(engine.download).not.toHaveBeenCalled();
  });

  it("экспортирует область, обведённую рамкой", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Экспорт" }));
    await user.click(screen.getByRole("radio", { name: "Выделенная область" }));
    await user.click(screen.getByRole("button", { name: "Выбрать область" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const overlay = screen.getByTestId("export-area-overlay");
    fireEvent.pointerDown(overlay, { button: 0, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(overlay, { clientX: 100, clientY: 50 });
    fireEvent.pointerUp(overlay);

    expect(screen.getByTestId("export-area-frame")).toHaveTextContent(
      "200 × 150",
    );
    await user.click(screen.getByRole("button", { name: "Экспортировать" }));

    expect(engine.exportImage).toHaveBeenCalledWith({
      area: { minX: 100, minY: 50, maxX: 300, maxY: 200 },
      scale: 2,
    });
    expect(engine.download).toHaveBeenCalledWith(image, "Ретро итоги.png");
    expect(screen.queryByTestId("export-area-overlay")).not.toBeInTheDocument();
  });

  it("берёт выделенные элементы в рамку сразу", async () => {
    engine.selection = { minX: 10, minY: 20, maxX: 110, maxY: 70 };
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Экспорт" }));
    await user.click(screen.getByRole("radio", { name: "Выделенная область" }));
    await user.click(screen.getByRole("button", { name: "Выбрать область" }));

    await user.click(screen.getByRole("button", { name: "Экспортировать" }));

    expect(engine.exportImage).toHaveBeenCalledWith({
      area: engine.selection,
      scale: 2,
    });
  });

  it("затемнение не пропадает, когда начинают новую рамку", async () => {
    engine.selection = { minX: 10, minY: 20, maxX: 110, maxY: 70 };
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Экспорт" }));
    await user.click(screen.getByRole("radio", { name: "Выделенная область" }));
    await user.click(screen.getByRole("button", { name: "Выбрать область" }));
    expect(screen.getByTestId("export-area-frame")).toBeInTheDocument();

    fireEvent.pointerDown(screen.getByTestId("export-area-overlay"), {
      button: 0,
      clientX: 300,
      clientY: 200,
    });

    expect(screen.getByTestId("export-area-frame")).toBeInTheDocument();
  });

  it("затемнение не пропадает, когда рамку тянут через линию", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Экспорт" }));
    await user.click(screen.getByRole("radio", { name: "Выделенная область" }));
    await user.click(screen.getByRole("button", { name: "Выбрать область" }));
    const overlay = screen.getByTestId("export-area-overlay");

    fireEvent.pointerDown(overlay, { button: 0, clientX: 100, clientY: 100 });
    fireEvent.pointerMove(overlay, { clientX: 200, clientY: 200 });
    expect(screen.getByTestId("export-area-frame")).toHaveTextContent(
      "100 × 100",
    );
    fireEvent.pointerMove(overlay, { clientX: 100.5, clientY: 250 });

    const frame = screen.getByTestId("export-area-frame");
    expect(frame).toBeInTheDocument();
    expect(frame).toBeEmptyDOMElement();
  });

  it("без рамки просит выделить область, Escape выходит из режима", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "Экспорт" }));
    await user.click(screen.getByRole("radio", { name: "Выделенная область" }));
    await user.click(screen.getByRole("button", { name: "Выбрать область" }));

    await user.click(screen.getByRole("button", { name: "Экспортировать" }));
    expect(engine.toast).toHaveBeenCalledWith({
      variant: "error",
      title: "Выделите область рамкой",
    });
    expect(engine.exportImage).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");
    expect(screen.queryByTestId("export-area-overlay")).not.toBeInTheDocument();
  });
});
