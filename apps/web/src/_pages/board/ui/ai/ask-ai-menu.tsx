"use client";

import { Sparkles } from "lucide-react";

import { IconButton } from "@/shared/ui/icon-button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/shared/ui/menu";
import { Separator } from "@/shared/ui/separator";
import { Tooltip } from "@/shared/ui/tooltip";

import { askAiActions } from "../../config/ai";
import { iconProps, menuIconProps } from "../../config/icons";
import { useAskAi } from "../../model/ai-chat";
import { useReadOnly } from "../../model/read-only";

export function AskAiMenu() {
  const readOnly = useReadOnly();
  const ask = useAskAi();

  if (readOnly) return null;

  return (
    <>
      <Menu>
        <Tooltip label="Спросить ИИ">
          <MenuTrigger
            render={
              <IconButton
                aria-label="Спросить ИИ"
                className="text-foreground data-[popup-open]:bg-muted"
              >
                <Sparkles {...iconProps} />
              </IconButton>
            }
          />
        </Tooltip>
        <MenuContent
          side="top"
          align="end"
          sideOffset={8}
          className="w-[240px]"
        >
          {askAiActions.map(({ label, icon: Icon }) => (
            <MenuItem
              key={label}
              icon={<Icon {...menuIconProps} />}
              onClick={() => void ask(label)}
            >
              {label}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
      <Separator orientation="vertical" decorative />
    </>
  );
}
