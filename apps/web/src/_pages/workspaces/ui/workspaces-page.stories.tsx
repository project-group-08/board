import type { Meta, StoryObj } from "@storybook/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

import { authSessionQueryOptions } from "@/shared/api";

import { WorkspacesPage } from "./workspaces-page";

function Example() {
  const [queryClient] = useState(() => {
    const client = new QueryClient();
    client.setQueryData(authSessionQueryOptions().queryKey, {
      username: "Александр",
      needsProfile: false,
      email: "alexander@example.com",
    });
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
