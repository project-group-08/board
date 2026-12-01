import { zodResolver } from "@hookform/resolvers/zod";
import {
  RequestEmailLinkSchema,
  type RequestEmailLink,
} from "@tabula/contracts/http/auth";
import { useMutation } from "@tanstack/react-query";
import type { RefObject } from "react";
import { useForm } from "react-hook-form";

import { AuthRequestError, requestEmailLink } from "@/shared/api";
import { Button } from "@/shared/ui/button";
import { Field } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";

const linkClassName =
  "text-foreground font-medium underline decoration-from-font cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2";

export function EmailForm({
  inputRef,
  registering,
  email,
  onSent,
  onSwitch,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  registering: boolean;
  email: string;
  onSent: (email: string) => void;
  onSwitch: (email: string) => void;
}) {
  const {
    register,
    getValues,
    handleSubmit,
    formState: { errors },
  } = useForm<RequestEmailLink>({
    defaultValues: { email },
    resolver: zodResolver(RequestEmailLinkSchema),
  });
  const send = useMutation({
    mutationFn: requestEmailLink,
  });
  const { ref, ...emailField } = register("email");

  return (
    <>
      <form
        className="flex flex-col gap-6"
        noValidate
        onSubmit={(event) =>
          void handleSubmit((data) =>
            send.mutate(data, { onSuccess: () => onSent(data.email) }),
          )(event)
        }
      >
        <Field
          label="Почта"
          error={errors.email && "Введите корректный адрес почты"}
        >
          {(control) => (
            <Input
              className="aria-[invalid=true]:focus:border-accent focus:shadow-none focus:outline-none"
              {...control}
              {...emailField}
              ref={(input) => {
                inputRef.current = input;
                ref(input);
              }}
              type="email"
              placeholder="name@company.ru"
              autoComplete="email"
            />
          )}
        </Field>
        {send.isError && <EmailError error={send.error} />}
        <Button type="submit" variant="accent" loading={send.isPending}>
          {registering ? "Создать аккаунт" : "Получить ссылку"}
        </Button>
      </form>
      <p className="text-muted-foreground text-center text-sm/5">
        {registering ? "Уже есть аккаунт? " : "Нет аккаунта? "}
        <button
          type="button"
          className={linkClassName}
          onClick={() => onSwitch(getValues("email"))}
        >
          {registering ? "Войти" : "Зарегистрироваться"}
        </button>
      </p>
      <p className="text-muted-foreground text-center text-[13px]/5">
        Продолжая, вы принимаете{" "}
        <span className="whitespace-nowrap underline decoration-from-font">
          условия использования
        </span>
        <br />
        <span className="whitespace-nowrap">
          и{" "}
          <span className="underline decoration-from-font">
            политику конфиденциальности
          </span>
        </span>
      </p>
    </>
  );
}

function EmailError({ error }: { error: Error }) {
  return (
    <p role="alert" className="text-destructive text-sm/5">
      {error instanceof AuthRequestError && error.status === 429
        ? "Слишком много запросов. Попробуйте чуть позже."
        : "Не удалось отправить ссылку. Попробуйте ещё раз."}
    </p>
  );
}

export function CheckEmail({
  email,
  onEdit,
}: {
  email: string;
  onEdit: () => void;
}) {
  const resend = useMutation({ mutationFn: requestEmailLink });

  return (
    <>
      <Button
        variant="outline"
        loading={resend.isPending}
        onClick={() => resend.mutate({ email })}
      >
        Отправить ссылку снова
      </Button>
      {resend.isError && <EmailError error={resend.error} />}
      {resend.isSuccess && (
        <output className="sr-only">Ссылка отправлена повторно</output>
      )}
      <p className="text-muted-foreground text-center text-sm/5">
        Не та почта?{" "}
        <button type="button" className={linkClassName} onClick={onEdit}>
          Изменить
        </button>
      </p>
    </>
  );
}
