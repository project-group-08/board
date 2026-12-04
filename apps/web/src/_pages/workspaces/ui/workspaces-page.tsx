"use client";

import { useQuery } from "@tanstack/react-query";

import { authSessionQueryOptions } from "@/shared/api";

export function WorkspacesPage() {
  const session = useQuery({
    ...authSessionQueryOptions(),
    // Доступ проверяет Guard; страница только подписывается на общий профиль.
    enabled: false,
  });

  return (
    <main className="mx-auto flex max-w-2xl flex-col items-start gap-4 p-6">
      <h1 className="text-2xl font-medium">Рабочее пространство</h1>
      <p className="text-muted-foreground">{session.data?.username}</p>
    </main>
  );
}
