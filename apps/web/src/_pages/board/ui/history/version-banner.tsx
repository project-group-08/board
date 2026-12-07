"use client";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/shared/ui/dialog";
import { useToast } from "@/shared/ui/toast";

import {
  formatVersionDate,
  formatVersionDay,
} from "../../lib/format-version-date";
import { versionRestoredMessage } from "../../lib/version-restored";
import { useBoardUi } from "../../model/board-ui";
import { useReadOnly } from "../../model/read-only";
import { useBoardVersions } from "../../model/versions";

export function VersionBanner() {
  const previewId = useBoardUi((state) => state.previewVersionId);
  const previewVersion = useBoardUi((state) => state.previewVersion);
  const restoreOpen = useBoardUi((state) => state.restoreOpen);
  const setRestoreOpen = useBoardUi((state) => state.setRestoreOpen);
  const closeHistory = useBoardUi((state) => state.closeHistory);
  const toast = useToast();
  const readOnly = useReadOnly();
  const version = useBoardVersions().find(({ id }) => id === previewId);

  if (!version) return null;

  const restore = () => {
    closeHistory();
    toast.add({
      variant: "success",
      ...versionRestoredMessage(version.createdAt, null),
    });
  };

  return (
    <output
      data-history-keep=""
      className="border-border bg-background text-foreground absolute bottom-[68px] left-1/2 z-10 box-border flex max-w-[calc(100%-var(--space-32))] -translate-x-1/2 flex-wrap items-center gap-[var(--space-8)] rounded-[var(--radius-md)] border py-[3px] pr-[3px] pl-[11px]"
    >
      <span className="[font:var(--type-label)]">
        {`Версия от ${formatVersionDate(version.createdAt)}`}
      </span>
      <Button variant="ghost" onClick={() => previewVersion(null)}>
        К текущей версии
      </Button>
      {!readOnly && (
        <Dialog open={restoreOpen} onOpenChange={setRestoreOpen}>
          <Button variant="accent" onClick={() => setRestoreOpen(true)}>
            Восстановить
          </Button>
          <DialogContent
            title={`Восстановить версию от ${formatVersionDay(version.createdAt)}?`}
            description={
              "Доска изменится у всех, кто сейчас на ней работает. Текущее состояние сохранится в истории, к нему можно будет вернуться"
            }
            actions={
              <>
                <DialogClose render={<Button variant="outline" />}>
                  Отмена
                </DialogClose>
                <Button variant="accent" onClick={restore}>
                  Восстановить
                </Button>
              </>
            }
          />
        </Dialog>
      )}
    </output>
  );
}
