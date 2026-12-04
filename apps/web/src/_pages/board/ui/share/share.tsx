"use client";

import { ChevronRight, Globe } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/shared/ui/button";
import {
  LinkAccessMenu,
  type LinkAccessValue,
} from "@/shared/ui/link-access-menu";
import { SharePopover } from "@/shared/ui/share-popover";

import { useBoardUi } from "../../model/board-ui";

const labels = {
  title: "Поделиться доской",
  close: "Закрыть",
  copy: "Скопировать ссылку",
  copied: "Ссылка скопирована",
  inviteInput: "Адреса приглашённых",
  invitePlaceholder: "Почты через запятую",
  invite: "Пригласить",
  access: "Кто имеет доступ",
};

const accessLabels: Record<LinkAccessValue, string> = {
  none: "нет доступа",
  view: "могут смотреть",
  edit: "могут редактировать",
};

const accessMenuLabels: Record<LinkAccessValue, string> = {
  none: "Нет доступа",
  view: "Могут смотреть",
  edit: "Могут редактировать",
};

const iconProps = { size: 16, strokeWidth: 1.5 } as const;

export function Share() {
  const open = useBoardUi((state) => state.shareOpen);
  const setOpen = useBoardUi((state) => state.setShareOpen);
  const [copied, setCopied] = useState(false);
  const [invite, setInvite] = useState("");
  const [access, setAccess] = useState<LinkAccessValue>("view");

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copyLink = () => {
    navigator.clipboard.writeText(window.location.href).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  };

  return (
    <SharePopover
      trigger={
        <Button variant="accent" className="h-[44px] px-[19px]">
          Поделиться
        </Button>
      }
      open={open}
      onOpenChange={setOpen}
      copied={copied}
      onCopyLink={copyLink}
      inviteValue={invite}
      onInviteValueChange={setInvite}
      inviteDisabled
      onInvite={() => undefined}
      labels={labels}
      accessContent={
        <div className="flex min-w-0 flex-wrap items-center gap-[12px]">
          <span className="flex size-[32px] shrink-0 items-center justify-center">
            <Globe aria-hidden="true" {...iconProps} />
          </span>
          <span className="min-w-[120px] flex-1 [overflow-wrap:anywhere] [font:var(--type-body-s)]">
            Все, у кого есть ссылка
          </span>
          <LinkAccessMenu
            trigger={
              <Button
                variant="ghost"
                aria-label={`Доступ по ссылке: ${accessLabels[access]}`}
                className="h-auto min-w-0 px-[6px] py-[6px] text-right font-normal whitespace-normal"
                trailingIcon={<ChevronRight {...iconProps} />}
              >
                {accessLabels[access]}
              </Button>
            }
            value={access}
            labels={accessMenuLabels}
            onValueChange={setAccess}
          />
        </div>
      }
    />
  );
}
