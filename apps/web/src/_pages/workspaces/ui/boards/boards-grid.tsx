import { MoreHorizontal } from "lucide-react";
import { Dispatch, SetStateAction } from "react";

import { BoardCard } from "@/shared/ui/board-card";
import { BoardMenu } from "@/shared/ui/board-menu";
import { IconButton } from "@/shared/ui/icon-button";

import { Filters } from "../../model/filter";
import BoardsToolbar from "./boards-toolbar";

const boards = [
  { name: "Архитектура платёжного сервиса", updated: "12 минут назад", id: 1 },
  { name: "Мозговой штурм: онбординг", updated: "2 часа назад", id: 2 },
  { name: "Карта пути пользователя", updated: "вчера", id: 3 },
  { name: "Схема микросервисов v2", updated: "вчера", id: 4 },
  { name: "Ретро спринта 42", updated: "3 дня назад", id: 5 },
  { name: "План релиза 3.0", updated: "5 ноября", id: 6 },
  { name: "Интеграция с Telegram-ботом", updated: "3 ноября", id: 7 },
  { name: "Идеи для лендинга", updated: "1 ноября", id: 8 },
  { name: "ER-диаграмма заказов", updated: "28 октября", id: 9 },
  { name: "Воронка регистрации", updated: "24 октября", id: 10 },
  { name: "План на I квартал", updated: "17 октября", id: 11 },
  { name: "Структура базы знаний", updated: "9 октября", id: 12 },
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
        {boards.map(({ name, updated, id }) => (
          <BoardCard
            key={id}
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
