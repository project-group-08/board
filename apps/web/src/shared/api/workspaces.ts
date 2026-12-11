import {
  GetWorkspacesResponseSchema,
  WorkspaceSummarySchema,
  type CreateWorkspace,
} from "@tabula/contracts/http/workspaces";
import { queryOptions } from "@tanstack/react-query";

import { requestWithSession } from "./auth";

const createdWorkspaceSchema = WorkspaceSummarySchema.pick({ id: true });

export function workspacesQueryOptions(email: string) {
  return queryOptions({
    queryKey: ["workspaces", email] as const,
    queryFn: async ({ signal }) => {
      const response = await requestWithSession("/api/workspaces", { signal });
      return GetWorkspacesResponseSchema.parse(await response.json())
        .workspaces;
    },
    retry: false,
    networkMode: "always",
  });
}

export async function createWorkspace(body: CreateWorkspace) {
  const response = await requestWithSession("/api/workspaces", {
    method: "POST",
    body,
  });
  return createdWorkspaceSchema.parse(await response.json());
}
