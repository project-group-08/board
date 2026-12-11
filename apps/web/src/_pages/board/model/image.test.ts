import type { BoardEditor, BoardElement, Uploader } from "apeiro";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  imageFitOf,
  imageFitPatch,
  readImageFile,
  replaceImagePatch,
  stopCrop,
} from "./image";

const wide = { source: "blob:wide", naturalWidth: 400, naturalHeight: 200 };
const tall = { source: "blob:tall", naturalWidth: 100, naturalHeight: 200 };

function image(extra: Record<string, unknown> = {}): BoardElement {
  return {
    id: "img",
    type: "image",
    x: 0,
    y: 0,
    width: 200,
    height: 200,
    rotation: 0,
    z: 0,
    fill: 0,
    stroke: 0,
    strokeWidth: 0,
    radius: 6,
    media: wide,
    ...extra,
  } as BoardElement;
}

const rect = { ...image(), type: "rect", media: undefined } as BoardElement;

describe("imageFitOf", () => {
  it("по умолчанию у изображения режим fill", () => {
    expect(imageFitOf(image())).toBe("fill");
    expect(imageFitOf(image({ imageFit: "fit" }))).toBe("fit");
  });

  it("у фигуры и у изображения без файла режима нет", () => {
    expect(imageFitOf(rect)).toBeNull();
    expect(imageFitOf(image({ media: undefined }))).toBeNull();
  });
});

describe("imageFitPatch", () => {
  it("fit вписывает пропорции картинки в рамку вокруг её центра", () => {
    expect(imageFitPatch(image(), "fit")).toEqual({
      imageFit: "fit",
      x: 0,
      y: 50,
      width: 200,
      height: 100,
    });
  });

  it("fill оставляет рамку как есть", () => {
    expect(imageFitPatch(image({ imageFit: "crop" }), "fill")).toEqual({
      imageFit: "fill",
    });
  });

  it("фигуру не трогает", () => {
    expect(imageFitPatch(rect, "fit")).toBeNull();
  });
});

describe("replaceImagePatch", () => {
  it("в fill меняет только файл", () => {
    expect(replaceImagePatch(image(), tall)).toEqual({ media: tall });
  });

  it("из crop возвращает в fill, чтобы не исказить новую картинку", () => {
    const cropped = image({
      imageFit: "crop",
      crop: { x: 0.1, y: 0, width: 0.5, height: 1 },
    });

    expect(replaceImagePatch(cropped, tall)).toEqual({
      media: tall,
      imageFit: "fill",
    });
  });

  it("в fit подгоняет рамку под новую картинку", () => {
    expect(replaceImagePatch(image({ imageFit: "fit" }), tall)).toEqual({
      media: tall,
      x: 50,
      y: 0,
      width: 100,
      height: 200,
    });
  });

  it("фигуру не трогает", () => {
    expect(replaceImagePatch(rect, tall)).toBeNull();
  });
});

describe("readImageFile", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("читает размер картинки и загружает файл", async () => {
    const close = vi.fn<() => void>();
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => ({ width: 640, height: 480, close })),
    );
    const upload = vi.fn<Uploader>(async () => "https://storage/cat.png");
    const file = new File(["x"], "cat.png", { type: "image/png" });

    await expect(readImageFile(file, upload)).resolves.toEqual({
      source: "https://storage/cat.png",
      mime: "image/png",
      name: "cat.png",
      naturalWidth: 640,
      naturalHeight: 480,
    });
    expect(upload).toHaveBeenCalledWith(file);
    expect(close).toHaveBeenCalledOnce();
  });

  it("не загружает файл, который не картинка", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => {
        throw new DOMException("bad", "InvalidStateError");
      }),
    );
    const upload = vi.fn<Uploader>(async () => "url");

    await expect(
      readImageFile(new File(["x"], "a.txt"), upload),
    ).rejects.toThrow("bad");
    expect(upload).not.toHaveBeenCalled();
  });
});

describe("stopCrop", () => {
  function editor(cropping: string | null) {
    const overlay = { cropping, request: vi.fn<() => void>() };
    return { overlay, board: { overlay } as unknown as BoardEditor };
  }

  it("выключает режим обрезки и перерисовывает оверлей", () => {
    const { overlay, board } = editor("img");

    stopCrop(board);

    expect(overlay.cropping).toBeNull();
    expect(overlay.request).toHaveBeenCalledOnce();
  });

  it("без обрезки оверлей не трогает", () => {
    const { overlay, board } = editor(null);

    stopCrop(board);

    expect(overlay.request).not.toHaveBeenCalled();
  });

  it("не падает, пока доска не смонтирована", () => {
    expect(() =>
      stopCrop({ overlay: null } as unknown as BoardEditor),
    ).not.toThrow();
  });
});
