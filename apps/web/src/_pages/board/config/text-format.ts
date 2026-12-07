import type { BooleanStyle, TextAlign } from "apeiro";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Strikethrough,
  Underline,
} from "lucide-react";

import type { IconOption } from "./options";

export const textStyles: readonly IconOption<BooleanStyle>[] = [
  { value: "bold", label: "Жирный", icon: Bold },
  { value: "italic", label: "Курсив", icon: Italic },
  { value: "underline", label: "Подчёркнутый", icon: Underline },
  { value: "strike", label: "Зачёркнутый", icon: Strikethrough },
];

export const textAligns: readonly IconOption<TextAlign>[] = [
  { value: "left", label: "По левому краю", icon: AlignLeft },
  { value: "center", label: "По центру", icon: AlignCenter },
  { value: "right", label: "По правому краю", icon: AlignRight },
];

export const fontSizes = [12, 14, 16, 20, 24, 32, 48] as const;
