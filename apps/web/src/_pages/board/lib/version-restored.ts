import { formatVersionDay } from "./format-version-date";

export function versionRestoredMessage(
  createdAt: Date,
  author: string | null,
  now = new Date(),
) {
  return {
    title: `Восстановлена версия от ${formatVersionDay(createdAt, now)}`,
    description:
      author === null
        ? "Прежнее состояние доски сохранено в истории"
        : `Автор: ${author}. Ваши последние правки сохранены в истории`,
  };
}
