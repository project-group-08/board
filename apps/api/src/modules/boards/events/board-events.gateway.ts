import {
  HttpException,
  Inject,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import {
  type OnGatewayConnection,
  type OnGatewayInit,
  WebSocketGateway,
} from "@nestjs/websockets";
import {
  BOARD_EVENTS_NAMESPACE,
  type BoardEventsClientToServerEvents,
  type BoardEventsServerToClientEvents,
  type BoardSubscriptionReply,
  BoardSubscriptionSchema,
} from "@tabula/contracts/ws";
import type { Socket } from "socket.io";

import { RateLimiter } from "../../../common/rate-limiter.js";
import {
  SocketAuthenticator,
  type SocketUserData,
} from "../../auth/socket-auth.js";
import { BoardsService } from "../boards.service.js";
import {
  BoardEventsService,
  type EventsNamespace,
  boardEventsChannel,
} from "./board-events.service.js";

type EventsSocket = Socket<
  BoardEventsClientToServerEvents,
  BoardEventsServerToClientEvents,
  Record<string, never>,
  SocketUserData
>;

const SUBSCRIBES_PER_SECOND = 5;
const SUBSCRIBES_BURST = 20;

@WebSocketGateway({
  namespace: BOARD_EVENTS_NAMESPACE,
  serveClient: false,
})
export class BoardEventsGateway implements OnGatewayInit, OnGatewayConnection {
  private readonly logger = new Logger(BoardEventsGateway.name);

  constructor(
    @Inject(SocketAuthenticator) private readonly auth: SocketAuthenticator,
    @Inject(BoardsService) private readonly boards: BoardsService,
    @Inject(BoardEventsService) private readonly events: BoardEventsService,
  ) {}

  afterInit(namespace: EventsNamespace) {
    this.events.attach(namespace);
    namespace.use(this.auth.middleware());
  }

  handleConnection(socket: EventsSocket) {
    this.auth.watch(socket, () => undefined);
    const limiter = new RateLimiter(SUBSCRIBES_PER_SECOND, SUBSCRIBES_BURST);
    socket.on("board:subscribe", (raw, reply) => {
      if (!limiter.take()) {
        if (typeof reply === "function") {
          reply({ ok: false, error: "Слишком много запросов" });
        }
        return;
      }
      void this.subscribe(socket, raw, reply);
    });
    socket.on("board:unsubscribe", (raw) => {
      const message = BoardSubscriptionSchema.safeParse(raw);
      if (message.success) {
        void socket.leave(boardEventsChannel(message.data.boardId));
      }
    });
  }

  private async subscribe(
    socket: EventsSocket,
    raw: unknown,
    reply: (reply: BoardSubscriptionReply) => void,
  ) {
    if (typeof reply !== "function") {
      return;
    }

    const message = BoardSubscriptionSchema.safeParse(raw);
    if (!message.success) {
      reply({ ok: false, error: "Неверный запрос подписки" });
      return;
    }

    try {
      const { role } = await this.boards.getAccess(
        socket.data.user,
        message.data.boardId,
      );
      await socket.join(boardEventsChannel(message.data.boardId));
      reply({ ok: true, role });
    } catch (error) {
      if (!(error instanceof HttpException)) {
        this.logger.error(
          `Сбой подписки на события доски ${message.data.boardId}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
      reply({
        ok: false,
        error:
          error instanceof NotFoundException
            ? "Доска не найдена"
            : "Не удалось подписаться",
      });
    }
  }
}
