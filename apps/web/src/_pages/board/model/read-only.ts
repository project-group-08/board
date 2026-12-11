import type { BoardEditor } from "apeiro";
import { useBoardState } from "apeiro/react";

const selectReadOnly = (editor: BoardEditor) => editor.readOnly;

export function useReadOnly() {
  return useBoardState(selectReadOnly);
}
