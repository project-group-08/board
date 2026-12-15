"use client";

import { useBoard } from "apeiro/react";
import { useEffect, useRef } from "react";

import { useToast } from "@/shared/ui/toast";

import { deletionTitle, remoteDeletion } from "../../model/conflict";
import { useEditLocks } from "../../model/presence";

// Другой участник удалил блок, который этот пользователь правил: предлагаем вернуть.
export function DeletionNotice() {
  const board = useBoard();
  const toast = useToast();
  const locks = useEditLocks();
  // Выделение удалившего обычно приходит пустым раньше самого удаления: помним, кто
  // держал элемент последним.
  const holders = useRef(new Map<string, string>());

  useEffect(() => {
    for (const lock of locks) holders.current.set(lock.elementId, lock.name);
  }, [locks]);

  useEffect(() => {
    // Движок сам убирает удалённое из выделения, и это может случиться раньше, чем
    // сработает подписка ниже: такие ид держим до конца текущей задачи.
    let selected = new Set(board.selection.ids);
    let editing = board.text.editing;
    const pruned = new Set<string>();
    const remember = (ids: Iterable<string>) => {
      for (const id of ids) {
        if (board.scene.has(id)) continue;
        if (pruned.size === 0) queueMicrotask(() => pruned.clear());
        pruned.add(id);
      }
    };
    const offSelection = board.on("selection", () => {
      const next = new Set(board.selection.ids);
      remember([...selected].filter((id) => !next.has(id)));
      selected = next;
    });
    const offEditing = board.on("editing", () => {
      if (editing && editing !== board.text.editing) remember([editing]);
      editing = board.text.editing;
    });
    const offScene = board.scene.subscribe((changes) => {
      const mine = new Set([...selected, ...pruned]);
      if (editing) mine.add(editing);
      const deletion = remoteDeletion(changes, mine);
      if (!deletion) return;
      toast.add({
        variant: "error",
        title: deletionTitle(
          holders.current.get(deletion.target.id) ?? null,
          deletion.target,
        ),
        description: "Вы редактировали его в этот момент",
        action: {
          label: "Вернуть",
          onClick: () =>
            board.scene.transact(() => {
              for (const element of deletion.elements) {
                if (!board.scene.has(element.id)) board.scene.add(element);
              }
            }),
        },
      });
    });
    return () => {
      offSelection();
      offEditing();
      offScene();
    };
  }, [board, toast]);

  return null;
}
