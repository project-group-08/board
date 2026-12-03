"use client";

import {
  isCancelledError,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { AuthRequestError, authSessionQueryOptions } from "@/shared/api";
import { Button } from "@/shared/ui/button";

import { saveAuthReturnPath } from "../lib/auth-return-path";
import { authHref } from "./auth-entry";
import { NameDialog } from "./name-dialog";

const sessionOptions = authSessionQueryOptions();

function isUnauthorized(error: unknown) {
  return error instanceof AuthRequestError && error.status === 401;
}

function ProfileLoading({ children }: { children?: ReactNode }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setVisible(true), 250);
    return () => window.clearTimeout(timeout);
  }, []);

  return (
    <main className="bg-background flex min-h-dvh flex-col items-center justify-center gap-4 p-6">
      <output className="flex size-6 items-center justify-center">
        {visible && (
          <>
            <span className="sr-only">Загрузка профиля…</span>
            <LoaderCircle
              aria-hidden="true"
              className="text-muted-foreground size-6 animate-spin motion-reduce:animate-none"
            />
          </>
        )}
      </output>
      {children}
    </main>
  );
}

function LoginRedirect({ pathname }: { pathname: string }) {
  const router = useRouter();
  const started = useRef(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    saveAuthReturnPath(pathname);
    router.replace(authHref("login"));
  }, [pathname, router]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setVisible(true), 5000);
    return () => window.clearTimeout(timeout);
  }, []);

  return (
    <p
      className={visible ? undefined : "sr-only"}
      aria-live="polite"
      aria-atomic="true"
    >
      {visible && (
        <>
          Переход задерживается.{" "}
          <a className="text-primary underline" href={authHref("login")}>
            Войти
          </a>
        </>
      )}
    </p>
  );
}

export function AuthGuard({
  children,
  pathname,
}: {
  children: ReactNode;
  pathname: string;
}) {
  const queryClient = useQueryClient();
  const [access, setAccess] = useState<
    "checking" | "confirmed" | "failed" | "unauthorized"
  >("checking");

  // Подписываемся до запуска useQuery, чтобы отличить итог запроса от записи в кэш.
  useEffect(() => {
    const cache = queryClient.getQueryCache();
    return cache.subscribe((event) => {
      if (
        event.type !== "updated" ||
        event.query !== cache.find({ queryKey: sessionOptions.queryKey })
      ) {
        return;
      }

      // Только итог запроса меняет доступ; запись в кэш и начало refetch его не подтверждают.
      const { action } = event;
      if (action.type === "success" && !action.manual) setAccess("confirmed");
      if (action.type === "error" && !isCancelledError(action.error)) {
        setAccess(isUnauthorized(action.error) ? "unauthorized" : "failed");
      }
    });
  }, [queryClient]);
  const session = useQuery(sessionOptions);

  if (access === "failed" && !session.isFetching) {
    return (
      <main className="flex flex-col items-start gap-4 p-6">
        <p role="alert">Не удалось загрузить профиль.</p>
        <Button onClick={() => void session.refetch()}>
          Попробовать снова
        </Button>
      </main>
    );
  }

  if (access !== "confirmed" || !session.data) {
    return (
      <ProfileLoading>
        {access === "unauthorized" && <LoginRedirect pathname={pathname} />}
      </ProfileLoading>
    );
  }

  if (session.data.needsProfile) {
    return (
      <NameDialog
        onDone={(profile) => {
          queryClient.setQueryData(sessionOptions.queryKey, profile);
        }}
        onError={(error) => {
          if (isUnauthorized(error)) setAccess("unauthorized");
        }}
      />
    );
  }

  return children;
}
