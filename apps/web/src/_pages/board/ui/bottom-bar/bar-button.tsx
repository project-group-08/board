import type { LucideIcon } from "lucide-react";

import { IconButton } from "@/shared/ui/icon-button";
import { Tooltip } from "@/shared/ui/tooltip";

import { iconProps } from "../../config/icons";

export function BarButton({
  label,
  shortcut,
  icon: Icon,
  disabled,
  onClick,
}: {
  label: string;
  shortcut?: string;
  icon: LucideIcon;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <Tooltip label={label} shortcut={shortcut}>
      <IconButton
        aria-label={label}
        disabled={disabled}
        className="text-foreground hover:not-disabled:bg-muted size-[36px] disabled:opacity-40"
        onClick={onClick}
      >
        <Icon {...iconProps} />
      </IconButton>
    </Tooltip>
  );
}
