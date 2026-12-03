import {
  AuthSessionSchema,
  VerifyEmailLinkSchema,
  type RequestEmailLink,
  type UpdateAuthProfile,
  type VerifyEmailLink,
} from "@tabula/contracts/http/auth";
import { queryOptions } from "@tanstack/react-query";

export class AuthRequestError extends Error {
  constructor(
    readonly status: number,
    message = "Не удалось выполнить запрос",
  ) {
    super(message);
  }
}

async function request(path: string, method: string, body?: object) {
  const response = await fetch(`/api/auth/${path}`, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    ...(body
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  if (!response.ok) {
    throw new AuthRequestError(response.status);
  }
  return response;
}

export async function requestEmailLink(body: RequestEmailLink) {
  await request("email-link", "POST", body);
}

export async function verifyEmailLink(body: VerifyEmailLink) {
  if (!VerifyEmailLinkSchema.safeParse(body).success) {
    throw new AuthRequestError(400, "Некорректная ссылка");
  }
  return AuthSessionSchema.parse(
    await (await request("email-link/verify", "POST", body)).json(),
  );
}

let refreshInFlight: Promise<void> | undefined;

async function refreshSession() {
  if (!refreshInFlight) {
    const refresh = async () => {
      // Другая вкладка могла обновить cookie, пока эта ждала блокировку.
      try {
        await request("session", "GET");
      } catch (error) {
        if (!(error instanceof AuthRequestError) || error.status !== 401)
          throw error;
        await request("refresh", "POST");
      }
    };
    refreshInFlight = (
      navigator.locks
        ? navigator.locks.request("tabula-auth-refresh", refresh)
        : refresh()
    ).finally(() => {
      refreshInFlight = undefined;
    });
  }
  await refreshInFlight;
}

async function withSession(path: string, method: string, body?: object) {
  try {
    return await request(path, method, body);
  } catch (error) {
    if (!(error instanceof AuthRequestError) || error.status !== 401)
      throw error;
    await refreshSession();
    return request(path, method, body);
  }
}

export async function readAuthSession() {
  return AuthSessionSchema.parse(
    await (await withSession("session", "GET")).json(),
  );
}

export function authSessionQueryOptions() {
  return queryOptions({
    queryKey: ["auth", "session"] as const,
    queryFn: readAuthSession,
    retry: false,
    staleTime: 0,
    refetchOnMount: "always",
    // Проверка доступа должна завершаться ошибкой сети, а не ждать reconnect.
    networkMode: "always",
  });
}

export async function updateAuthProfile(body: UpdateAuthProfile) {
  return AuthSessionSchema.parse(
    await (await withSession("profile", "PATCH", body)).json(),
  );
}
