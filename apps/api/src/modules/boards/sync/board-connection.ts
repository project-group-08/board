import { HttpException, type Logger } from "@nestjs/common";
import {
  BOARD_AWARENESS_MAX_BYTES,
  BOARD_DOCUMENT_MAX_BYTES,
  type BoardRole,
} from "@tabula/contracts/common";
import {
  type BoardSyncReply,
  BoardSyncRequestSchema,
  SocketBinarySchema,
} from "@tabula/contracts/ws";

import { RateLimiter } from "../../../common/rate-limiter.js";
import type { BoardsService } from "../boards.service.js";
import { stampAwarenessUpdate } from "./awareness-update.js";
import type { BoardRoom } from "./board-room.js";
import type { BoardRoomsService } from "./board-rooms.service.js";
import { BoardSyncError, clientMessage } from "./sync-errors.js";
import type { BoardSocket } from "./sync-socket.js";

const UPDATES_PER_SECOND = 100;
const UPDATES_BURST = 300;
const AWARENESS_PER_SECOND = 60;
const AWARENESS_BURST = 120;

const PRESENCE_ACCESS_CHECK_MS = 10_000;

export class BoardConnection {
  private room: BoardRoom | undefined;
  private clientId: number | undefined;

  private role: BoardRole = "viewer";
  private closed = false;

  private queue: Promise<void> = Promise.resolve();

  private pendingUpdates: Uint8Array[] = [];
  private readonly updateLimiter = new RateLimiter(
    UPDATES_PER_SECOND,
    UPDATES_BURST,
  );
  private readonly awarenessLimiter = new RateLimiter(
    AWARENESS_PER_SECOND,
    AWARENESS_BURST,
  );
  private accessCheckedAt = 0;
  private accessCheck: Promise<void> | undefined;

  constructor(
    private readonly socket: BoardSocket,
    private readonly boards: BoardsService,
    private readonly rooms: BoardRoomsService,
    private readonly logger: Logger,
  ) {}

  listen() {
    this.socket.on("apeiro:sync", (request, reply) => {
      this.enqueue(() => this.sync(request, reply));
    });
    this.socket.on("apeiro:update", (update) => {
      this.receiveUpdate(update);
    });
    this.socket.on("apeiro:awareness", (update) => {
      this.receiveAwareness(update);
    });
    this.socket.on("disconnect", () => {
      this.closed = true;
      if (this.room) {
        this.rooms.leave(this.room, this.socket, this.clientId);
      }
    });
  }

  private enqueue(task: () => Promise<void>) {
    this.queue = this.queue.then(task).catch((error: unknown) => {
      this.logger.error(
        `Сбой обработки сокета доски ${this.room?.boardId}`,
        error instanceof Error ? error.stack : String(error),
      );
    });
  }

  private async sync(raw: unknown, reply: (snapshot: BoardSyncReply) => void) {
    if (typeof reply !== "function") {
      return;
    }

    try {
      const request = BoardSyncRequestSchema.safeParse(raw);
      if (!request.success) {
        throw new BoardSyncError("Неверный запрос синхронизации");
      }
      const { roomId, clientId } = request.data;
      const update = toBytes(request.data.update, BOARD_DOCUMENT_MAX_BYTES);
      if (
        this.room &&
        (this.room.boardId !== roomId || this.clientId !== clientId)
      ) {
        throw new BoardSyncError(
          "Для каждой доски и документа нужен отдельный сокет",
        );
      }

      const { role } = await this.boards.getAccess(this.user, roomId);
      if (this.closed) {
        return;
      }
      const room = await this.rooms.enter(roomId, this.socket.id, clientId);

      if (this.closed) {
        this.rooms.leave(room, this.socket, clientId);
        return;
      }
      this.room = room;
      this.clientId = clientId;
      this.role = role;
      this.accessCheckedAt = Date.now();
      await this.socket.join(room.channel);

      this.rooms.applyClientUpdate(room, update, role, this.socket);
      const state = await this.rooms.encodeState(room);
      reply({ ok: true, ...state });
    } catch (error) {
      this.log(error);
      reply({ ok: false, error: clientMessage(error) });
    }
  }

  private receiveUpdate(raw: unknown) {
    if (!this.updateLimiter.take()) {
      this.reject(new BoardSyncError("Слишком много изменений"));
      this.socket.disconnect(true);
      return;
    }
    try {
      this.pendingUpdates.push(toBytes(raw, BOARD_DOCUMENT_MAX_BYTES));
    } catch (error) {
      this.reject(error);
      return;
    }
    if (this.pendingUpdates.length === 1) {
      this.enqueue(() => this.applyPendingUpdates());
    }
  }

  private async applyPendingUpdates() {
    const updates = this.pendingUpdates.splice(0);
    const room = this.room;

    if (!room || updates.length === 0) {
      return;
    }

    try {
      const { role } = await this.boards.getAccess(this.user, room.boardId);
      this.role = role;
      this.accessCheckedAt = Date.now();
      if (room.closed) {
        throw new BoardSyncError("Доска недоступна");
      }
      for (const update of updates) {
        this.rooms.applyClientUpdate(room, update, role, this.socket);
      }
    } catch (error) {
      this.reject(error);
    }
  }

  private receiveAwareness(raw: unknown) {
    const room = this.room;

    if (!room || this.clientId === undefined || !this.awarenessLimiter.take()) {
      return;
    }

    try {
      const update = stampAwarenessUpdate(
        toBytes(raw, BOARD_AWARENESS_MAX_BYTES),
        this.clientId,
        this.user,
        this.role,
      );
      this.recheckAccessInBackground(room.boardId);
      this.rooms.applyClientAwareness(room, update, this.socket);
    } catch (error) {
      this.reject(error);
    }
  }

  private recheckAccessInBackground(boardId: string) {
    if (
      this.accessCheck ||
      Date.now() - this.accessCheckedAt < PRESENCE_ACCESS_CHECK_MS
    ) {
      return;
    }

    this.accessCheck = this.boards
      .getAccess(this.user, boardId)
      .then(
        ({ role }) => {
          this.role = role;
          this.accessCheckedAt = Date.now();
        },
        (error: unknown) => {
          this.reject(error);
          this.socket.disconnect(true);
        },
      )
      .finally(() => {
        this.accessCheck = undefined;
      });
  }

  private reject(error: unknown) {
    this.log(error);
    this.socket.emit("apeiro:error", clientMessage(error));
  }

  private log(error: unknown) {
    const boardId = this.room?.boardId ?? "без доски";
    if (error instanceof BoardSyncError || error instanceof HttpException) {
      this.logger.warn(
        `Отклонён запрос к доске ${boardId}: ${clientMessage(error)}`,
      );
    } else {
      this.logger.error(
        `Ошибка синхронизации доски ${boardId}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  private get user() {
    return this.socket.data.user;
  }
}

function toBytes(value: unknown, limit: number) {
  const binary = SocketBinarySchema.safeParse(value);
  if (!binary.success) {
    throw new BoardSyncError("Ожидались двоичные данные");
  }
  const bytes =
    binary.data instanceof Uint8Array
      ? binary.data
      : new Uint8Array(binary.data);
  if (bytes.byteLength > limit) {
    throw new BoardSyncError("Слишком большое сообщение");
  }
  return bytes;
}
