import type { CapKind, ConnectorRoute, LineDash } from "apeiro";

import type { LabeledOption } from "./options";

export const capKinds: readonly LabeledOption<CapKind>[] = [
  { value: "none", label: "Без наконечника" },
  { value: "arrow", label: "Стрелка" },
  { value: "triangle", label: "Треугольник" },
  { value: "circle", label: "Круг" },
  { value: "diamond", label: "Ромб" },
];

export const connectorRoutes: readonly LabeledOption<ConnectorRoute>[] = [
  { value: "straight", label: "Прямая" },
  { value: "elbow", label: "Ломаная" },
  { value: "curve", label: "Плавная" },
];

export const lineDashes: readonly LabeledOption<LineDash>[] = [
  { value: "solid", label: "Сплошная" },
  { value: "dashed", label: "Пунктир" },
  { value: "dotted", label: "Точки" },
];
