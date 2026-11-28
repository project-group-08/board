"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { AuthLink, NameDialog, authHref } from "@/features/auth";
import { AuthRequestError, readAuthSession } from "@/shared/api";
import { Button } from "@/shared/ui/button";

const sessionKey = ["auth", "session"] as const;

export function WorkspacesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = useQuery({
    queryKey: sessionKey,
    queryFn: readAuthSession,
    retry: false,
  });
  const unauthorized =
    session.error instanceof AuthRequestError && session.error.status === 401;

  useEffect(() => {
    if (unauthorized) router.replace(authHref("login"));
  }, [router, unauthorized]);

  if (session.isPending)
    return (
      <main className="p-6">
        <output>Загрузка профиля…</output>
      </main>
    );
  if (session.isError) {
    return (
      <main className="flex flex-col items-start gap-4 p-6">
        <p role="alert">
          {unauthorized
            ? "Войдите, чтобы открыть рабочее пространство."
            : "Не удалось загрузить профиль."}
        </p>
        {unauthorized ? (
          <AuthLink mode="login" variant="accent">
            Войти
          </AuthLink>
        ) : (
          <Button onClick={() => void session.refetch()}>
            Попробовать снова
          </Button>
        )}
      </main>
    );
  }
  if (session.data.needsProfile) {
    return (
      <NameDialog
        onDone={(profile) => {
          queryClient.setQueryData(sessionKey, profile);
        }}
        onError={(error) => {
          if (error instanceof AuthRequestError && error.status === 401)
            router.replace(authHref("login"));
        }}
      />
    );
  }

  return (
    <main className="mx-auto flex max-w-2xl flex-col items-start gap-4 p-6">
      <h1 className="text-2xl font-medium">Рабочее пространство</h1>
      <p className="text-muted-foreground">{session.data.username}</p>
    </main>
  );
}
