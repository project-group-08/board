import {
  isShape,
  type BoardEditor,
  type BoardElement,
  type ElementPatch,
  type MediaFile,
  type ShapeElement,
  type Uploader,
} from "apeiro";

export type ImageFit = NonNullable<ShapeElement["imageFit"]>;

type Size = { width: number; height: number };

export function imageFitOf(element: BoardElement): ImageFit | null {
  if (!isShape(element) || element.type !== "image" || !element.media) {
    return null;
  }
  return element.imageFit ?? "fill";
}

export function imageFitPatch(
  element: BoardElement,
  fit: Exclude<ImageFit, "crop">,
): ElementPatch | null {
  if (!isShape(element) || imageFitOf(element) === null) return null;
  if (fit === "fill") return { imageFit: "fill" };
  return { imageFit: "fit", ...fitBox(element, sizeOf(element)) };
}

export function replaceImagePatch(
  element: BoardElement,
  media: MediaFile,
): ElementPatch | null {
  const fit = imageFitOf(element);
  if (!isShape(element) || fit === null) return null;
  if (fit === "crop") return { media, imageFit: "fill" };
  if (fit === "fit") return { media, ...fitBox(element, sizeOf({ media })) };
  return { media };
}

export function stopCrop(board: BoardEditor) {
  const overlay = board.overlay;
  if (overlay === null || overlay.cropping === null) return;
  overlay.cropping = null;
  overlay.request();
}

export async function readImageFile(
  file: File,
  upload: Uploader,
): Promise<MediaFile> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = bitmap;
  bitmap.close();
  return {
    source: await upload(file),
    mime: file.type,
    name: file.name,
    naturalWidth: width,
    naturalHeight: height,
  };
}

function sizeOf({ media }: { media?: MediaFile | undefined }): Size | null {
  const width = media?.naturalWidth;
  const height = media?.naturalHeight;
  return width && height ? { width, height } : null;
}

function fitBox(element: ShapeElement, size: Size | null) {
  if (size === null) return {};
  const aspect = size.width / size.height;
  const width = Math.min(element.width, element.height * aspect);
  const height = width / aspect;
  return {
    x: element.x + (element.width - width) / 2,
    y: element.y + (element.height - height) / 2,
    width,
    height,
  };
}
