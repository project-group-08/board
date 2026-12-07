import { hexColor, type BoardThemeName } from "apeiro";

import type { ColorPickerOption } from "@/shared/ui/color-picker";

type BoardColor = ColorPickerOption & { darkLabel?: string };

const boardColors: readonly BoardColor[] = [
  { value: "light-red", color: "#fee2e2", label: "Светло-красный" },
  { value: "light-yellow", color: "#fef9c3", label: "Светло-жёлтый" },
  { value: "light-green", color: "#dcfce7", label: "Светло-зелёный" },
  { value: "light-blue", color: "#dbeafe", label: "Светло-голубой" },
  { value: "red", color: "#dc2626", label: "Красный" },
  { value: "yellow", color: "#eab308", label: "Жёлтый" },
  { value: "green", color: "#22c55e", label: "Зелёный" },
  { value: "blue", color: "#2563eb", label: "Синий" },
  { value: "deep-red", color: "#991b1b", label: "Тёмно-красный" },
  { value: "deep-yellow", color: "#a16207", label: "Тёмно-жёлтый" },
  { value: "deep-green", color: "#15803d", label: "Тёмно-зелёный" },
  { value: "deep-blue", color: "#1e40af", label: "Тёмно-синий" },
];

const boardNeutrals: readonly BoardColor[] = [
  { value: "white", color: "#ffffff", label: "Белый", darkLabel: "Тёмный" },
  { value: "black", color: "#18181b", label: "Чёрный", darkLabel: "Светлый" },
];

const darkBoardColors: ReadonlyMap<string, string> = new Map([
  ["#ffffff", "#0e0e10"],
  ["#18181b", "#f4f4f5"],
  ["#f4f4f5", "#1c1c1f"],
  ["#71717a", "#a1a1aa"],
  ["#1f2937", "#f4f4f5"],
]);

export function drawnColor(hex: string, theme: BoardThemeName) {
  if (theme !== "dark") return hex;
  return darkBoardColors.get(hex.toLowerCase()) ?? hex;
}

export function packedToHex(color: number) {
  return `#${(color >>> 8).toString(16).padStart(6, "0")}`;
}

const palette = [...boardColors, ...boardNeutrals];

function pickerOptions(theme: BoardThemeName): readonly ColorPickerOption[] {
  return palette.map((option) => ({
    value: option.value,
    color: drawnColor(option.color, theme),
    label: theme === "dark" ? (option.darkLabel ?? option.label) : option.label,
  }));
}

export const paletteOptions: Readonly<
  Record<BoardThemeName, readonly ColorPickerOption[]>
> = {
  light: pickerOptions("light"),
  dark: pickerOptions("dark"),
};

const colorByValue: ReadonlyMap<string, number> = new Map(
  palette.map((option) => [option.value, hexColor(option.color)]),
);

const valueByColor: ReadonlyMap<number, string> = new Map(
  palette.map((option) => [hexColor(option.color), option.value]),
);

export function paletteValueOf(color: number | null) {
  return color === null ? "" : (valueByColor.get(color) ?? "");
}

export function paletteColorOf(value: string) {
  return colorByValue.get(value);
}
