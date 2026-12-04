import { LayoutGrid, Plus, Type, type LucideIcon } from "lucide-react";

export const quickPrompts = [
  "Сделать резюме",
  "Сгруппировать идеи",
  "Предложить дополнения",
  "Черновик схемы",
  "Идеи на стикерах",
] as const;

export const askAiActions: readonly { label: string; icon: LucideIcon }[] = [
  { label: "Сгруппировать идеи", icon: LayoutGrid },
  { label: "Сделать краткое резюме", icon: Type },
  { label: "Предложить дополнения", icon: Plus },
];
