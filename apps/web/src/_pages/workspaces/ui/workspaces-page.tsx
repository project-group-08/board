"use client";

// import { useQuery } from "@tanstack/react-query";
// import { useState } from "react";

// import { authSessionQueryOptions } from "@/shared/api";
import { Button } from "@/shared/ui/button";

// import { Filters } from "../model/filter";
import BoardsEmptyState from "./boards/boards-empty-state";
import BoardsHeader from "./boards/boards-header";

export function WorkspacesPage() {
  // const session = useQuery({
  //   ...authSessionQueryOptions(),
  //   // Доступ проверяет Guard; страница только подписывается на общий профиль.
  //   enabled: false,
  // });
  // const [_filters, _setFilters] = useState<Filters>({
  //   search: "",
  //   owner: "все",
  //   updated: "за всё время",
  //   sort: "новые",
  // });

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[1184px] flex-col gap-6 p-8">
      <BoardsHeader
        actions={
          <div className="flex items-center gap-(--space-8)">
            <Button variant="outline">Пригласить</Button>
            <Button variant="accent">Создать доску</Button>
          </div>
        }
      />
      <main className="flex min-h-0 flex-1 flex-col">
        <BoardsEmptyState />
        {/* <BoardsGrid filters={filters} setFilters={setFilters} /> */}
      </main>
    </div>
  );
}
