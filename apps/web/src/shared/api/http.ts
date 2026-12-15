import type { QueryClient } from "@tanstack/react-query";

import { authSessionQueryOptions, refreshSession } from "./auth";

export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    message = "Не удалось выполнить запрос",
  ) {
    super(message);
  }
}

async function send(path: string, init: RequestInit) {
  const response = await fetch(`/api/${path}`, {
    cache: "no-store",
    ...init,
    credentials: "same-origin",
  });
  if (!response.ok) {
    throw new ApiRequestError(response.status);
  }
  return response;
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  try {
    return await send(path, init);
  } catch (error) {
    if (!(error instanceof ApiRequestError) || error.status !== 401) {
      throw error;
    }
    try {
      await refreshSession();
    } catch {
      // Обновить сессию не вышло: для вызывающего это тот же 401, а не сбой.
      throw error;
    }
    return send(path, init);
  }
}

export async function sessionFetch(
  client: QueryClient,
  path: string,
  init?: RequestInit,
) {
  try {
    return await apiFetch(path, init);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      void client.invalidateQueries(
        { queryKey: authSessionQueryOptions().queryKey, exact: true },
        { cancelRefetch: false },
      );
    }
    throw error;
  }
}

export function jsonBody(body: object): RequestInit {
  return {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}
