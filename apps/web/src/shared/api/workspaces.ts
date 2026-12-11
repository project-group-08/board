import {
  GetWorkspacesResponseSchema,
  WorkspaceSummarySchema,
  type CreateWorkspace,
} from "@tabula/contracts/http/workspaces";
import {
  queryOptions,
  type MutationFunctionContext,
  type QueryClient,
} from "@tanstack/react-query";

import {
  AuthRequestError,
  authSessionQueryOptions,
  requestWithSession,
} from "./auth";

const createdWorkspaceSchema = WorkspaceSummarySchema.pick({
  id: true,
  name: true,
});

async function requestWorkspaces(
  client: QueryClient,
  options: Parameters<typeof requestWithSession>[1],
) {
  try {
    return await requestWithSession("/api/workspaces", options);
  } catch (error) {
    if (error instanceof AuthRequestError && error.status === 401) {
      void client.invalidateQueries(
        { queryKey: authSessionQueryOptions().queryKey, exact: true },
        { cancelRefetch: false },
      );
    }
    throw error;
  }
}

export function workspacesQueryOptions(email: string) {
  return queryOptions({
    queryKey: ["workspaces", email] as const,
    queryFn: async ({ client, signal }) => {
      const response = await requestWorkspaces(client, { signal });
      return GetWorkspacesResponseSchema.parse(await response.json())
        .workspaces;
    },
    retry: false,
    networkMode: "always",
  });
}

export async function createWorkspace(
  body: CreateWorkspace,
  { client }: MutationFunctionContext,
) {
  const response = await requestWorkspaces(client, {
    method: "POST",
    body,
  });
  return createdWorkspaceSchema.parse(await response.json());
}
