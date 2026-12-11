"use client";

import type { AuthSession } from "@tabula/contracts/http/auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { authSessionQueryOptions, workspacesQueryOptions } from "@/shared/api";
import { Button } from "@/shared/ui/button";

import BoardsEmptyState from "./boards/boards-empty-state";
import BoardsHeader from "./boards/boards-header";
import { CreateWorkspaceDialog } from "./sidebar/create-workspace-dialog";
import { WorkspaceSidebar } from "./sidebar/workspace-sidebar";

const memberPlural = new Intl.PluralRules("ru");
const memberForms = { one: "участник", few: "участника" } as const;

function memberLabel(count: number) {
  const form = memberPlural.select(count);
  const label =
    form === "one" || form === "few" ? memberForms[form] : "участников";
  return `${count} ${label}`;
}

function initial(name: string) {
  return Array.from(name.trimStart())[0]?.toLocaleUpperCase("ru") ?? "";
}

function WorkspacesScreen({ profile }: { profile: AuthSession }) {
  const queryClient = useQueryClient();
  const options = workspacesQueryOptions(profile.email);
  const list = useQuery(options);
  const [selectedId, setSelectedId] = useState<string>();
  const [createOpen, setCreateOpen] = useState(false);

  const name = profile.username ?? profile.email;
  const items = (list.data ?? []).map(({ id, name, memberCount }) => ({
    id,
    name,
    meta: memberLabel(memberCount),
    markFallback: initial(name),
  }));
  const workspace = items.find((item) => item.id === selectedId) ?? items[0];
  const sidebarStatus = list.isPending ? (
    <output className="text-muted-foreground text-sm">
      Загрузка пространств…
    </output>
  ) : list.isError ? (
    <div className="flex flex-col gap-2">
      <p role="alert" className="text-destructive text-sm">
        Не удалось загрузить пространства
      </p>
      <Button
        variant="outline"
        loading={list.isFetching}
        onClick={() => void list.refetch()}
      >
        Попробовать снова
      </Button>
    </div>
  ) : undefined;

  return (
    <div className="flex min-h-dvh min-w-0 flex-col md:flex-row">
      <WorkspaceSidebar
        className="min-h-0 w-full border-r-0 border-b md:min-h-dvh md:w-64 md:border-r md:border-b-0"
        workspace={workspace}
        workspaces={items}
        onSelectWorkspace={setSelectedId}
        onCreateWorkspace={() => setCreateOpen(true)}
        links={{ boards: "#boards" }}
        currentSection="boards"
        status={sidebarStatus}
        profile={{ name, email: profile.email, avatarFallback: initial(name) }}
      />
      <div className="mx-auto flex w-full max-w-[1184px] min-w-0 flex-1 flex-col gap-6 p-4 sm:p-8">
        <BoardsHeader
          actions={
            <div className="flex flex-wrap items-center gap-(--space-8)">
              <Button variant="outline">Пригласить</Button>
              <Button variant="accent">Создать доску</Button>
            </div>
          }
        />
        <main id="boards" className="flex min-h-0 flex-1 flex-col">
          <BoardsEmptyState />
        </main>
      </div>
      {createOpen && (
        <CreateWorkspaceDialog
          onClose={() => setCreateOpen(false)}
          onCreated={(id) => {
            setSelectedId(id);
            setCreateOpen(false);
            void queryClient.invalidateQueries({ queryKey: options.queryKey });
          }}
        />
      )}
    </div>
  );
}

export function WorkspacesPage() {
  const session = useQuery({ ...authSessionQueryOptions(), enabled: false });
  return session.data ? (
    <WorkspacesScreen key={session.data.email} profile={session.data} />
  ) : null;
}
