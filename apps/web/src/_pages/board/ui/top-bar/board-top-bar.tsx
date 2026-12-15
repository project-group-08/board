"use client";

import { useQuery } from "@tanstack/react-query";
import type { CollaborationStatus } from "apeiro/react";

import { boardQueryOptions } from "@/shared/api";
import { routes } from "@/shared/routes";

import { useRenameBoard } from "../../api/rename-board";
import { useBoardSession } from "../../model/board-session";
import { useBoardUi } from "../../model/board-ui";
import { ConnectionLabel } from "../connection/connection";
import { PresenceAvatars } from "../presence/presence-avatars";
import { Share } from "../share/share";
import { TopBar } from "./top-bar";

export function BoardTopBar({
  title,
  status,
}: {
  title: string;
  status: CollaborationStatus;
}) {
  const { boardId, readOnly } = useBoardSession();
  const toggleHistory = useBoardUi((state) => state.toggleHistory);
  const toggleResolvedComments = useBoardUi(
    (state) => state.toggleResolvedComments,
  );
  const setExportOpen = useBoardUi((state) => state.setExportOpen);
  const rename = useRenameBoard(boardId);
  const workspaceId = useQuery({
    ...boardQueryOptions(boardId),
    select: (board) => board.workspaceId,
  }).data;

  return (
    <TopBar
      title={title}
      backHref={workspaceId ? routes.workspace(workspaceId) : routes.workspaces}
      onRename={readOnly ? undefined : (next) => rename.mutate(next)}
      onHistoryToggle={toggleHistory}
      onResolvedCommentsToggle={toggleResolvedComments}
      onExport={() => setExportOpen(true)}
      status={<ConnectionLabel status={status} />}
      presence={<PresenceAvatars />}
      share={readOnly ? undefined : <Share />}
    />
  );
}
