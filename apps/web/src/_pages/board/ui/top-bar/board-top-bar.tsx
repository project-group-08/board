"use client";

import { useBoardUi } from "../../model/board-ui";
import { useReadOnly } from "../../model/read-only";
import { ConnectionLabel } from "../connection/connection";
import { Presence } from "../presence/presence";
import { Share } from "../share/share";
import { TopBar } from "./top-bar";

export function BoardTopBar({
  title,
  onRename,
}: {
  title: string;
  onRename: (title: string) => void;
}) {
  const readOnly = useReadOnly();
  const toggleHistory = useBoardUi((state) => state.toggleHistory);
  const setExportOpen = useBoardUi((state) => state.setExportOpen);

  return (
    <TopBar
      title={title}
      onRename={readOnly ? undefined : onRename}
      onHistoryToggle={toggleHistory}
      onExport={() => setExportOpen(true)}
      share={<Share />}
      presence={<Presence />}
      status={<ConnectionLabel />}
    />
  );
}
