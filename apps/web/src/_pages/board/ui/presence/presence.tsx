"use client";

import type { Vec2 } from "apeiro";
import { useBoard } from "apeiro/react";
import { useState } from "react";

import { PresencePopover } from "@/shared/ui/presence-popover";

import {
  usePresencePeers,
  useReadCursor,
  type PresencePeer,
  type PresenceRole,
} from "../../model/presence";

const roleLabels: Record<PresenceRole, string> = {
  owner: "Владелец",
  editor: "Редактор",
  viewer: "Наблюдатель",
};

const MAX_AVATARS = 3;

export function Presence() {
  const peers = usePresencePeers();
  const readCursor = useReadCursor();
  const board = useBoard();
  const [open, setOpen] = useState(false);

  if (peers.length === 0) return null;

  const goToCursor = (id: string) => {
    const cursor = readCursor(id);
    if (!cursor) return;
    const center = board.camera.center();
    board.camera.set({
      x: board.camera.x + cursor.x - center.x,
      y: board.camera.y + cursor.y - center.y,
    });
    setOpen(false);
  };

  const shown = peers.slice(0, MAX_AVATARS);
  const hidden = peers.length - shown.length;
  const label = `На доске сейчас ${peers.length}`;

  return (
    <PresencePopover
      open={open}
      onOpenChange={setOpen}
      trigger={
        <button
          type="button"
          aria-label={label}
          className="flex h-[44px] shrink-0 cursor-pointer items-center rounded-[var(--radius-md)] border-0 bg-transparent p-0 focus-visible:shadow-[var(--shadow-focus)] focus-visible:outline-2 focus-visible:outline-transparent"
        >
          {shown.map((peer) => (
            <AvatarBubble key={peer.id} text={peer.fallback} />
          ))}
          {hidden > 0 && <AvatarBubble text={`+${hidden}`} muted />}
        </button>
      }
      participants={peers.map((peer) => toParticipant(peer, readCursor))}
      onParticipantSelect={goToCursor}
      showTitle={false}
      labels={{
        title: label,
        currentUser: "Вы",
      }}
    />
  );
}

function toParticipant(
  peer: PresencePeer,
  readCursor: (id: string) => Vec2 | null,
) {
  return {
    id: peer.id,
    name: peer.name,
    role: roleLabels[peer.role],
    avatarFallback: peer.fallback,
    isCurrentUser: peer.isCurrentUser,
    selectable: !peer.isCurrentUser && readCursor(peer.id) !== null,
  };
}

function AvatarBubble({
  text,
  muted = false,
}: {
  text: string;
  muted?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={`border-border bg-background relative box-border inline-flex size-[32px] shrink-0 items-center justify-center rounded-full border [font:var(--type-label)] not-first:-ml-[8px] ${muted ? "text-muted-foreground" : "text-foreground"}`}
    >
      {text}
    </span>
  );
}
