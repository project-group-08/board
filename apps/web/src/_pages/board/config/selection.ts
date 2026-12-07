import { Crop, Expand, Group, Shrink, Ungroup } from "lucide-react";

import type { ImageFit } from "../model/image";
import type { Grouping } from "../model/selection";
import type { IconOption } from "./options";

export const groupingActions: Record<Grouping, IconOption<Grouping>> = {
  group: { value: "group", label: "Сгруппировать", icon: Group },
  ungroup: { value: "ungroup", label: "Разгруппировать", icon: Ungroup },
};

export const imageFits: readonly IconOption<ImageFit>[] = [
  { value: "fill", label: "Заполнить", icon: Expand },
  { value: "fit", label: "Вписать", icon: Shrink },
  { value: "crop", label: "Обрезать", icon: Crop },
];

export const strokeWidths = [1, 2, 4, 8, 16] as const;
