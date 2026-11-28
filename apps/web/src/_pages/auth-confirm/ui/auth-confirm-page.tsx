"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

import {
  AuthDialogFrame,
  AuthLink,
  NameDialog,
  authHref,
} from "@/features/auth";
import { AuthRequestError, verifyEmailLink } from "@/shared/api";
import { Button } from "@/shared/ui/button";

export function AuthConfirmPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const token = useRef<string | null>(null);
  const { data, error, mutate } = useMutation({
    mutationFn: verifyEmailLink,
    onSuccess: (profile) => {
      queryClient.setQueryData(["auth", "session"], profile);
    },
  });

  useEffect(() => {
    if (token.current !== null) return;

    const { hash, pathname, search } = window.location;
    token.current = new URLSearchParams(hash.slice(1)).get("token") ?? "";
    window.history.replaceState(window.history.state, "", pathname + search);
    mutate({ token: token.current });
  }, [mutate]);

  useEffect(() => {
    if (data && !data.needsProfile) router.replace("/w");
  }, [data, router]);

  const invalidLink =
    error instanceof AuthRequestError && [400, 401].includes(error.status);
  const title = invalidLink
    ? "Ссылка недействительна"
    : error
      ? "Не удалось подтвердить почту"
      : "Подтверждаем почту";

  if (data?.needsProfile) {
    return (
      <NameDialog
        onClose={() => router.replace("/")}
        onDone={(profile) => {
          queryClient.setQueryData(["auth", "session"], profile);
          router.replace("/w");
        }}
      />
    );
  }

  return (
    <AuthDialogFrame
      open
      title={title}
      description={
        invalidLink ? "Запросите новую ссылку для входа." : undefined
      }
      onClose={() => router.replace(authHref("login"))}
    >
      {invalidLink && (
        <AuthLink mode="login" variant="accent">
          Вернуться ко входу
        </AuthLink>
      )}
      {error && !invalidLink && (
        <Button
          variant="accent"
          onClick={() => mutate({ token: token.current ?? "" })}
        >
          Попробовать снова
        </Button>
      )}
    </AuthDialogFrame>
  );
}
