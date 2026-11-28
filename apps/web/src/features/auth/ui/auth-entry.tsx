"use client";

import { Mail } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  createContext,
  Suspense,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { twMerge } from "tailwind-merge";
import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";

import { buttonVariants, type ButtonProps } from "@/shared/ui/button";
import { IconTile } from "@/shared/ui/icon-tile";

import { AuthDialogFrame } from "./auth-dialog-frame";
import { CheckEmail, EmailForm } from "./email-link-form";

type Mode = "login" | "register";
const authParam = "auth";
type DialogState = { open: boolean; mode: Mode; email: string; sent: boolean };
const formTitles = { login: "Вход", register: "Регистрация" } satisfies Record<
  Mode,
  string
>;
const OpenAuthContext = createContext<((mode: Mode) => void) | null>(null);

export function authHref(mode: Mode) {
  return `/?${authParam}=${mode}`;
}

function OpenAuthFromUrl({ onOpen }: { onOpen: (mode: Mode) => void }) {
  const mode = useSearchParams()?.get(authParam);

  useEffect(() => {
    if (mode !== "login" && mode !== "register") return;

    const url = new URL(window.location.href);
    url.searchParams.delete(authParam);
    window.history.replaceState(null, "", url);
    onOpen(mode);
  }, [mode, onOpen]);

  return null;
}

export function AuthEntry({ children }: { children: ReactNode }) {
  const emailInputRef = useRef<HTMLInputElement>(null);
  const [store] = useState(() =>
    createStore<DialogState>(() => ({
      open: false,
      mode: "register",
      sent: false,
      email: "",
    })),
  );
  const { open, mode, email, sent } = useStore(store);
  const openAuth = useCallback(
    (nextMode: Mode) =>
      store.setState({ open: true, mode: nextMode, email: "", sent: false }),
    [store],
  );

  return (
    <OpenAuthContext.Provider value={openAuth}>
      {children}
      <Suspense fallback={null}>
        <OpenAuthFromUrl onOpen={openAuth} />
      </Suspense>
      <AuthDialogFrame
        open={open}
        title={sent ? "Проверьте почту" : formTitles[mode]}
        description={
          sent && (
            <>
              Мы отправили ссылку для входа
              <br />
              на{" "}
              <span className="text-foreground font-medium break-all">
                {email}
              </span>
            </>
          )
        }
        leading={sent && <IconTile icon={<Mail strokeWidth={1.5} />} />}
        standalone={false}
        initialFocus={sent ? undefined : emailInputRef}
        onClose={() => store.setState({ open: false, sent: false })}
      >
        {sent ? (
          <CheckEmail
            email={email}
            onEdit={() => store.setState({ sent: false })}
          />
        ) : (
          <EmailForm
            key={mode}
            inputRef={emailInputRef}
            registering={mode === "register"}
            email={email}
            onSent={(sentEmail) =>
              store.setState({ email: sentEmail, sent: true })
            }
            onSwitch={(currentEmail) =>
              store.setState({
                mode: mode === "login" ? "register" : "login",
                email: currentEmail,
              })
            }
          />
        )}
      </AuthDialogFrame>
    </OpenAuthContext.Provider>
  );
}

export function AuthLink({
  mode,
  variant,
  size,
  className,
  children,
}: Pick<ButtonProps, "variant" | "size" | "className" | "children"> & {
  mode: Mode;
}) {
  const open = useContext(OpenAuthContext);

  return (
    <Link
      href={authHref(mode)}
      className={twMerge(buttonVariants({ variant, size }), className)}
      aria-haspopup={open ? "dialog" : undefined}
      onClick={(event) => {
        if (
          !open ||
          event.defaultPrevented ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        open(mode);
      }}
    >
      {children}
    </Link>
  );
}
