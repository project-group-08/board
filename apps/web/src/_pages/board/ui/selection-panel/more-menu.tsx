"use client";

import type { BoardEditor } from "apeiro";
import { useBoard } from "apeiro/react";
import { Copy, Download, Ellipsis, Trash2 } from "lucide-react";

import { IconButton } from "@/shared/ui/icon-button";
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@/shared/ui/menu";

import { iconProps, menuIconProps } from "../../config/icons";
import { download } from "../../lib/download";

export function MoreMenu() {
  const board = useBoard();

  return (
    <Menu>
      <MenuTrigger
        render={
          <IconButton aria-label="Ещё действия" className="text-foreground">
            <Ellipsis {...iconProps} />
          </IconButton>
        }
      />
      <MenuContent
        side="top"
        align="center"
        sideOffset={8}
        className="w-[194px]"
      >
        <MenuItem
          className="mb-[2px]"
          icon={<Copy {...menuIconProps} />}
          onClick={() => board.clipboard.copy()}
        >
          Копировать
        </MenuItem>
        <MenuItem
          icon={<Download {...menuIconProps} />}
          onClick={() => void exportSelection(board)}
        >
          Экспортировать выделенное
        </MenuItem>
        <MenuSeparator />
        <MenuItem
          destructive
          icon={<Trash2 {...menuIconProps} />}
          onClick={() => board.selection.delete()}
        >
          Удалить
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

async function exportSelection(board: BoardEditor) {
  const image = await board.exportImage({
    ids: board.selection.ids,
    scale: 2,
  });
  download(image, "selection.png");
}
