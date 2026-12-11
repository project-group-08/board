import type { Tool } from "apeiro";
import {
  AudioLines,
  Circle,
  Eraser,
  Hand,
  ImageIcon,
  MessageCircle,
  MousePointer2,
  MoveUpRight,
  Pencil,
  Pentagon,
  Square,
  StickyNote,
  Type,
} from "lucide-react";

import type { IconOption, IconOptions } from "./options";

export const pointerTools: IconOptions<Tool> = [
  { value: "select", label: "Выделение", icon: MousePointer2, shortcut: "V" },
  { value: "hand", label: "Рука", icon: Hand, shortcut: "H" },
];

export const shapeTools: IconOptions<Tool> = [
  { value: "rect", label: "Прямоугольник", icon: Square, shortcut: "R" },
  { value: "ellipse", label: "Эллипс", icon: Circle, shortcut: "O" },
  { value: "polygon", label: "Многоугольник", icon: Pentagon },
];

export const drawingTools: IconOptions<Tool> = [
  { value: "pen", label: "Карандаш", icon: Pencil, shortcut: "Shift P" },
  { value: "eraser", label: "Ластик", icon: Eraser, shortcut: "Shift E" },
];

export const stickyTool: IconOption<Tool> = {
  value: "sticky",
  label: "Стикер",
  icon: StickyNote,
  shortcut: "S",
};

export const textTool: IconOption<Tool> = {
  value: "text",
  label: "Текст",
  icon: Type,
  shortcut: "T",
};

export const connectorTool: IconOption<Tool> = {
  value: "connector",
  label: "Стрелка",
  icon: MoveUpRight,
  shortcut: "L",
};

export const commentTool: IconOption<Tool> = {
  value: "comment",
  label: "Комментарий",
  icon: MessageCircle,
  shortcut: "C",
};

export type MediaKind = "image" | "audio";

export const mediaKinds: IconOptions<MediaKind> = [
  { value: "image", label: "Изображение", icon: ImageIcon },
  { value: "audio", label: "Аудио", icon: AudioLines },
];

export const mediaAccept: Record<MediaKind, string> = {
  image: "image/*",
  audio: "audio/*",
};
