"use client";

import { useBoard } from "apeiro/react";
import { useState } from "react";

import { Button } from "@/shared/ui/button";
import { Dialog, DialogClose, DialogContent } from "@/shared/ui/dialog";
import { RadioItem } from "@/shared/ui/radio-item";
import { useToast } from "@/shared/ui/toast";

import { download } from "../../lib/download";
import { exportFileName } from "../../lib/export-file-name";
import { useBoardUi } from "../../model/board-ui";

type Scope = "board" | "area";

export function ExportDialog({ title }: { title: string }) {
  const board = useBoard();
  const toast = useToast();
  const open = useBoardUi((state) => state.exportOpen);
  const setOpen = useBoardUi((state) => state.setExportOpen);
  const startExportArea = useBoardUi((state) => state.startExportArea);
  const [scope, setScope] = useState<Scope>("board");
  const [pending, setPending] = useState(false);

  const submit = async () => {
    if (scope === "area") return startExportArea();

    setPending(true);
    try {
      download(await board.exportImage({ scale: 2 }), exportFileName(title));
      setOpen(false);
    } catch {
      toast.add({
        variant: "error",
        title: "Не удалось экспортировать доску",
      });
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        title="Экспорт в изображение"
        description={title}
        actions={
          <>
            <DialogClose render={<Button variant="outline" />}>
              Отмена
            </DialogClose>
            <Button
              variant="accent"
              loading={pending}
              loadingLabel="Готовим изображение"
              onClick={() => void submit()}
            >
              {scope === "area" ? "Выбрать область" : "Скачать PNG"}
            </Button>
          </>
        }
      >
        <fieldset className="m-0 flex flex-col gap-[var(--space-16)] border-0 p-0">
          <legend className="sr-only">Что экспортировать</legend>
          <RadioItem
            name="export-scope"
            label="Вся доска"
            description={"Всё, что есть на холсте"}
            checked={scope === "board"}
            onChange={() => setScope("board")}
          />
          <RadioItem
            name="export-scope"
            label="Выделенная область"
            description={
              "Выделите рамкой часть холста; выделенные элементы попадут в рамку сразу"
            }
            checked={scope === "area"}
            onChange={() => setScope("area")}
          />
        </fieldset>
      </DialogContent>
    </Dialog>
  );
}
