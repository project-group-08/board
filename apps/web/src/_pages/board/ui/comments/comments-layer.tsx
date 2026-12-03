"use client";

import type { Vec2 } from "apeiro";
import { useBoard, useBoardChange, useBoardState } from "apeiro/react";
import { useRef } from "react";

import { useDismiss } from "../../lib/use-dismiss";
import { useBoardUi } from "../../model/board-ui";
import {
  anchorAt,
  anchoredPoint,
  type CommentAnchor,
} from "../../model/comment-anchor";
import {
  useCommentThreads,
  useCreateComment,
  useMoveComment,
  useReplyComment,
  useResolveComment,
  type CommentThread,
} from "../../model/comments";
import { currentAuthor } from "../../model/current-author";
import { CommentComposer, CommentThreadCard } from "./comment-cards";
import { CommentPin, type PinDrag } from "./comment-pin";

export function CommentsLayer() {
  const threads = useCommentThreads();
  const draft = useBoardUi((state) => state.commentDraft);
  const openId = useBoardUi((state) => state.openThreadId);
  const close = useBoardUi((state) => state.closeComment);

  useDismiss(draft !== null || openId !== null, close, "data-comment-keep");
  useRememberAnchoredPlaces(threads);

  const visible = threads.filter((thread) => !thread.resolved);
  const open = visible.find((thread) => thread.id === openId);

  return (
    <div className="pointer-events-none! absolute inset-0 overflow-hidden">
      {visible.map((thread) => (
        <ThreadPin
          key={thread.id}
          thread={thread}
          open={thread.id === openId}
        />
      ))}
      {draft && <DraftComment at={draft} />}
      {open && <OpenThread key={open.id} thread={open} />}
    </div>
  );
}

function ThreadPin({ thread, open }: { thread: CommentThread; open: boolean }) {
  const board = useBoard();
  const openThread = useBoardUi((state) => state.openThread);
  const move = useMoveComment();
  const at = useScreenPoint(thread.at, thread.anchor);
  const drag = useBoardDrag(
    () => anchoredPoint(board.scene, thread.at, thread.anchor),
    (next) =>
      move(
        thread.id,
        next,
        anchorAt(board.scene, next, thread.anchor?.elementId),
      ),
  );
  const [first] = thread.messages;

  return (
    <CommentPin
      at={at}
      name={first?.author ?? ""}
      fallback={first?.authorFallback ?? ""}
      open={open}
      onClick={() => openThread(thread.id)}
      drag={drag}
    />
  );
}

function DraftComment({ at }: { at: Vec2 }) {
  const board = useBoard();
  const startComment = useBoardUi((state) => state.startComment);
  const openThread = useBoardUi((state) => state.openThread);
  const create = useCreateComment();
  const pin = useScreenPoint(at, null);
  const drag = useBoardDrag(() => at, startComment);

  return (
    <>
      <CommentPin
        at={pin}
        name={currentAuthor.author}
        fallback={currentAuthor.authorFallback}
        open
        drag={drag}
      />
      <CommentComposer
        pin={pin}
        onSubmit={(text) =>
          openThread(create(at, anchorAt(board.scene, at), text))
        }
      />
    </>
  );
}

function OpenThread({ thread }: { thread: CommentThread }) {
  const close = useBoardUi((state) => state.closeComment);
  const reply = useReplyComment();
  const resolve = useResolveComment();
  const pin = useScreenPoint(thread.at, thread.anchor);

  return (
    <CommentThreadCard
      pin={pin}
      thread={thread}
      onReply={(text) => reply(thread.id, text)}
      onResolve={() => {
        resolve(thread.id);
        close();
      }}
    />
  );
}

function useScreenPoint(at: Vec2, anchor: CommentAnchor | null): Vec2 {
  return useBoardState((editor) =>
    editor.camera.worldToScreen(anchoredPoint(editor.scene, at, anchor)),
  );
}

function useRememberAnchoredPlaces(threads: readonly CommentThread[]) {
  const board = useBoard();
  const move = useMoveComment();

  useBoardChange(() => {
    for (const thread of threads) {
      if (!thread.anchor) continue;
      const at = anchoredPoint(board.scene, thread.at, thread.anchor);
      if (at.x !== thread.at.x || at.y !== thread.at.y)
        move(thread.id, at, thread.anchor);
    }
  });
}

function useBoardDrag(origin: () => Vec2, apply: (at: Vec2) => void): PinDrag {
  const board = useBoard();
  const start = useRef<Vec2 | null>(null);

  return {
    start: () => {
      start.current = origin();
    },
    move: (from, to) => {
      const base = start.current ?? origin();
      const a = board.camera.clientToWorld(from.x, from.y);
      const b = board.camera.clientToWorld(to.x, to.y);
      apply({ x: base.x + b.x - a.x, y: base.y + b.y - a.y });
    },
  };
}
