import type { Meta, StoryObj } from "@storybook/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

import { authSessionQueryOptions, workspacesQueryOptions } from "@/shared/api";

import { WorkspacesPage } from "./workspaces-page";

function Example() {
  const [queryClient] = useState(() => {
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity } },
    });
    const profile = {
      username: "Александр",
      needsProfile: false,
      email: "alexander@example.com",
    };
    client.setQueryData(authSessionQueryOptions().queryKey, profile);
    client.setQueryData(workspacesQueryOptions(profile.email).queryKey, [
      {
        id: "8aee5cc0-dedf-4ced-8f91-79c2fd3bbf34",
        name: "Проектная группа",
        memberCount: 8,
      },
      {
        id: "97c64a2d-c26a-4f4a-9bcb-68f822dd1a45",
        name: "Личное пространство",
        memberCount: 1,
      },
    ]);
    return client;
  });

  return (
    <QueryClientProvider client={queryClient}>
      <WorkspacesPage />
    </QueryClientProvider>
  );
}

const meta = {
  title: "Pages/Workspaces",
  component: Example,
  parameters: { controls: { disable: true } },
} satisfies Meta<typeof Example>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
