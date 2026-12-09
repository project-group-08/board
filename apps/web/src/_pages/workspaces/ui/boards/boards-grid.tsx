import { MoreHorizontal } from "lucide-react";
import { Dispatch, SetStateAction } from "react";

import { BoardCard } from "@/shared/ui/board-card";
import { BoardMenu } from "@/shared/ui/board-menu";
import { IconButton } from "@/shared/ui/icon-button";

import { Filters } from "../../model/filter";
import BoardsToolbar from "./boards-toolbar";

const boards = [
  { name: "Архитектура платёжного сервиса", updated: "12 минут назад" },
  { name: "Мозговой штурм: онбординг", updated: "2 часа назад" },
  { name: "Карта пути пользователя", updated: "вчера" },
  { name: "Схема микросервисов v2", updated: "вчера" },
  { name: "Ретро спринта 42", updated: "3 дня назад" },
  { name: "План релиза 3.0", updated: "5 ноября" },
  { name: "Интеграция с Telegram-ботом", updated: "3 ноября" },
  { name: "Идеи для лендинга", updated: "1 ноября" },
  { name: "ER-диаграмма заказов", updated: "28 октября" },
  { name: "Воронка регистрации", updated: "24 октября" },
  { name: "План на I квартал", updated: "17 октября" },
  { name: "Структура базы знаний", updated: "9 октября" },
];

interface BoardsGridProps {
  filters: Filters;
  setFilters: Dispatch<SetStateAction<Filters>>;
}

const BoardsGrid = ({ filters, setFilters }: BoardsGridProps) => {
  return (
    <section className="flex flex-col gap-(--space-24)">
      <BoardsToolbar filters={filters} setFilters={setFilters} />
      <ul className="grid grid-cols-4 gap-(--space-16)">
        {boards.map(({ name, updated }) => (
          <BoardCard
            title={name}
            meta={`Изменена ${updated}`}
            href=""
            menu={
              <BoardMenu
                href=""
                labels={{
                  open: "Открыть",
                  rename: "Переименовать",
                  copy: "Копировать",
                  delete: "Удалить",
                }}
                onCopy={() => {}}
                onDelete={() => {}}
                onRename={() => {}}
                trigger={
                  <IconButton
                    aria-label="Действия с доской"
                    className="data-[popup-open]:bg-muted-hover"
                  >
                    <MoreHorizontal strokeWidth={1.5} />
                  </IconButton>
                }
              />
            }
          />
        ))}
      </ul>
    </section>
  );
};

export default BoardsGrid;
