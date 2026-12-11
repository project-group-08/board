import {
  AccessChangedSchema,
  BOARD_EVENTS_NAMESPACE,
  BoardMetaChangedSchema,
  BoardVersionCreatedSchema,
  BoardVersionRestoredSchema,
  CommentChangedSchema,
  CommentDeletedSchema,
  type AccessChanged,
  type BoardEventsClientToServerEvents,
  type BoardEventsServerToClientEvents,
  type BoardMetaChanged,
  type BoardVersionCreated,
  type BoardVersionRestored,
  type CommentChanged,
  type CommentDeleted,
} from "@tabula/contracts/ws";
import { io, type Socket } from "socket.io-client";
import type { z } from "zod";

import { refreshSession } from "./auth";

type EventsSocket = Socket<
  BoardEventsServerToClientEvents,
  BoardEventsClientToServerEvents
>;

export type BoardEventHandlers = {
  onAccessChanged?: (message: AccessChanged) => void;
  onMetaChanged?: (message: BoardMetaChanged) => void;
  onVersionCreated?: (message: BoardVersionCreated) => void;
  onVersionRestored?: (message: BoardVersionRestored) => void;
  onCommentChanged?: (message: CommentChanged) => void;
  onCommentDeleted?: (message: CommentDeleted) => void;
  // Сервер не подписал на доску: нет доступа или доски больше нет.
  onSubscribeDenied?: (error: string) => void;
  // Канал снова принял подписку после обрыва: события за время обрыва потеряны.
  onResubscribed?: () => void;
};

// joined: подписка уже была в канале, и следующий вход — повторный.
type Subscription = {
  boardId: string;
  handlers: BoardEventHandlers;
  joined: boolean;
};

let socket: EventsSocket | undefined;
const subscriptions = new Set<Subscription>();

function subscribedTo(boardId: string) {
  return [...subscriptions].filter((entry) => entry.boardId === boardId);
}

function join(events: EventsSocket, boardId: string) {
  events.emit("board:subscribe", { boardId }, (result) => {
    for (const entry of subscribedTo(boardId)) {
      if (!result.ok) {
        entry.handlers.onSubscribeDenied?.(result.error);
      } else if (entry.joined) {
        entry.handlers.onResubscribed?.();
      } else {
        entry.joined = true;
      }
    }
  });
}

function dispatch<T extends { boardId: string }>(
  schema: z.ZodType<T>,
  pick: (handlers: BoardEventHandlers) => ((message: T) => void) | undefined,
) {
  return (raw: unknown) => {
    const message = schema.safeParse(raw);
    if (!message.success) return;
    for (const entry of subscribedTo(message.data.boardId)) {
      pick(entry.handlers)?.(message.data);
    }
  };
}

function eventsSocket() {
  if (socket) return socket;
  const events: EventsSocket = io(BOARD_EVENTS_NAMESPACE, {
    autoConnect: false,
  });
  // Сервер не пустил или отключил сокет: обычно истекла сессия. Обновляем её один раз
  // до следующего удачного подключения, иначе отказ превратился бы в цикл запросов.
  let refreshed = false;
  const refreshAndReconnect = () => {
    if (refreshed || subscriptions.size === 0) return;
    refreshed = true;
    refreshSession().then(
      // Пока шло обновление, подписки могли закрыть.
      () => subscriptions.size > 0 && events.connect(),
      () => undefined,
    );
  };

  events.on("connect", () => {
    refreshed = false;
    for (const boardId of new Set([...subscriptions].map((s) => s.boardId))) {
      join(events, boardId);
    }
  });
  events.on("connect_error", () => {
    if (!events.active) refreshAndReconnect();
  });
  events.on("disconnect", (reason) => {
    if (reason === "io server disconnect") refreshAndReconnect();
  });
  events.on(
    "access:changed",
    dispatch(AccessChangedSchema, (h) => h.onAccessChanged),
  );
  events.on(
    "board:meta-changed",
    dispatch(BoardMetaChangedSchema, (h) => h.onMetaChanged),
  );
  events.on(
    "board:version-created",
    dispatch(BoardVersionCreatedSchema, (h) => h.onVersionCreated),
  );
  events.on(
    "board:version-restored",
    dispatch(BoardVersionRestoredSchema, (h) => h.onVersionRestored),
  );
  events.on(
    "comment:changed",
    dispatch(CommentChangedSchema, (h) => h.onCommentChanged),
  );
  events.on(
    "comment:deleted",
    dispatch(CommentDeletedSchema, (h) => h.onCommentDeleted),
  );
  socket = events;
  return events;
}

export function subscribeBoardEvents(
  boardId: string,
  handlers: BoardEventHandlers,
) {
  const events = eventsSocket();
  const current = subscribedTo(boardId);
  const first = current.length === 0;
  // Сокет уже в канале этой доски: новая подписка получает события сразу.
  const joined = events.connected && current.some((entry) => entry.joined);
  const entry = { boardId, handlers, joined };
  subscriptions.add(entry);
  if (!events.connected) {
    events.connect();
  } else if (first) {
    join(events, boardId);
  }

  return () => {
    subscriptions.delete(entry);
    if (subscribedTo(boardId).length > 0) return;
    if (events.connected) events.emit("board:unsubscribe", { boardId });
    if (subscriptions.size === 0) events.disconnect();
  };
}
