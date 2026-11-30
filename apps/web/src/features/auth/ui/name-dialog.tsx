"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  UpdateAuthProfileSchema,
  type AuthSession,
  type UpdateAuthProfile,
} from "@tabula/contracts/http/auth";
import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";
import { useForm } from "react-hook-form";

import { AuthRequestError, updateAuthProfile } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Field } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";

import { AuthDialogFrame } from "./auth-dialog-frame";

export function NameDialog({
  onDone,
  onError,
}: {
  onDone: (profile: AuthSession) => void;
  onError: (error: Error) => void;
}) {
  const nameInputRef = useRef<HTMLInputElement>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UpdateAuthProfile>({
    resolver: zodResolver(UpdateAuthProfileSchema),
    defaultValues: { username: "" },
  });
  const save = useMutation({
    mutationFn: updateAuthProfile,
    onError,
  });
  const { ref, ...usernameField } = register("username");
  const message =
    save.error instanceof AuthRequestError && save.error.status === 401
      ? "Сессия истекла. Войдите снова."
      : "Не удалось сохранить имя. Попробуйте ещё раз.";

  return (
    <AuthDialogFrame
      open
      title="Как вас зовут?"
      description="Это имя увидят участники доски"
      showClose={false}
      initialFocus={nameInputRef}
    >
      <form
        className="flex flex-col gap-6"
        onSubmit={(event) =>
          void handleSubmit((data) => save.mutate(data, { onSuccess: onDone }))(
            event,
          )
        }
        noValidate
      >
        <Field
          label="Имя"
          error={errors.username && "Введите имя до 100 символов"}
        >
          {(control) => (
            <Input
              className="aria-[invalid=true]:focus:border-accent focus:shadow-none focus:outline-none"
              {...control}
              {...usernameField}
              ref={(input) => {
                nameInputRef.current = input;
                ref(input);
              }}
              placeholder="Никита"
              autoComplete="name"
            />
          )}
        </Field>
        {save.isError && (
          <p role="alert" className="text-destructive text-sm/5">
            {message}
          </p>
        )}
        <Button type="submit" variant="accent" loading={save.isPending}>
          Продолжить
        </Button>
      </form>
    </AuthDialogFrame>
  );
}
