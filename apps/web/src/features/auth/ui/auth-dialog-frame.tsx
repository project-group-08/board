"use client";

import { clsx } from "clsx";

import {
  Dialog,
  DialogContent,
  type DialogContentProps,
} from "@/shared/ui/dialog";

import { AuthThemeButton } from "./auth-theme-button";

type AuthDialogFrameProps = Pick<
  DialogContentProps,
  | "title"
  | "description"
  | "leading"
  | "showClose"
  | "children"
  | "initialFocus"
> & {
  open: boolean;
  onClose?: () => void;
  standalone?: boolean;
};

export function AuthDialogFrame({
  open,
  onClose,
  standalone = true,
  children,
  ...content
}: AuthDialogFrameProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next, details) => {
        if (next) return;
        if (onClose) onClose();
        else details.cancel();
      }}
    >
      <DialogContent
        {...content}
        align="center"
        dimBackground={!standalone}
        className={clsx(
          "max-w-[400px] gap-6",
          standalone && "translate-none! scale-none! transition-opacity",
        )}
      >
        {children}
        {standalone && <AuthThemeButton />}
      </DialogContent>
    </Dialog>
  );
}
