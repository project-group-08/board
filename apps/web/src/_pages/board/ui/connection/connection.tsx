"use client";

import { useEffect, useRef } from "react";

import { ConnectionStatus } from "@/shared/ui/connection-status";
import { useToast } from "@/shared/ui/toast";

import { useOnline } from "../../model/connection";

export function ConnectionLabel() {
  const online = useOnline();

  return (
    <output className="flex min-w-0 items-center">
      {!online && (
        <ConnectionStatus state="offline" text="Нет соединения" size="large" />
      )}
    </output>
  );
}

export function ConnectionToasts() {
  const online = useOnline();
  const toast = useToast();
  const wasOffline = useRef(false);

  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
      return;
    }
    if (!wasOffline.current) return;
    wasOffline.current = false;
    toast.add({
      variant: "success",
      title: "Связь восстановлена",
      description: "Доска обновлена",
    });
  }, [online, toast]);

  return null;
}
