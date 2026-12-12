import type { IncomingHttpHeaders } from "node:http";

import { Inject, Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { UserSummary } from "@tabula/contracts/common";

import { toUserSummary } from "../../common/user-summary.js";
import { ACCESS_COOKIE, readSessionCookie } from "./session-cookies.js";
import { SessionService } from "./session.service.js";

// id сессии строкой: данные сокета не должны содержать bigint.
export type SocketUserData = { user: UserSummary; sessionId: string };

type HandshakeSocket = {
  handshake: { headers: IncomingHttpHeaders };
  data: Partial<SocketUserData>;
};

type WatchedSocket = {
  data: Partial<SocketUserData>;
  once(event: "disconnect", listener: () => void): unknown;
  disconnect(close: boolean): unknown;
};

// Как часто перепроверяем сессию у открытого сокета: выход из аккаунта и истечение
// сессии закрывают его не позже этого срока.
const SESSION_CHECK_MS = 30_000;

// Общая проверка подключения для сокета документа и канала событий.
@Injectable()
export class SocketAuthenticator {
  private readonly logger = new Logger(SocketAuthenticator.name);
  private readonly checkEvery: number;

  constructor(
    @Inject(ConfigService) private readonly config: ConfigService,
    @Inject(SessionService) private readonly sessions: SessionService,
  ) {
    this.checkEvery = Number(
      config.get<string>("SOCKET_SESSION_CHECK_MS") ?? SESSION_CHECK_MS,
    );
  }

  async authenticate(headers: IncomingHttpHeaders): Promise<SocketUserData> {
    // CORS у WebSocket не работает, поэтому чужие сайты отсекаем сами.
    if (!fromApp(this.config.get<string>("APP_URL"), headers)) {
      throw new Error("Недопустимый источник подключения");
    }

    const session = await this.sessions.requireSession(
      readSessionCookie(headers.cookie, ACCESS_COOKIE),
    );
    return {
      user: toUserSummary(session.user),
      sessionId: session.id.toString(),
    };
  }

  // Для server.use(): проверяем до подключения, иначе события пришли бы раньше, чем мы
  // узнали пользователя. Причину отказа клиенту не называем.
  middleware() {
    return (socket: HandshakeSocket, next: (error?: Error) => void) => {
      this.authenticate(socket.handshake.headers).then(
        ({ user, sessionId }) => {
          socket.data.user = user;
          socket.data.sessionId = sessionId;
          next();
        },
        () => next(new Error("Нет доступа")),
      );
    };
  }

  // Сокет живёт дольше access-токена, поэтому сессию проверяем по таймеру.
  // onExpired сообщает клиенту причину до разрыва.
  watch(socket: WatchedSocket, onExpired: () => void) {
    const sessionId = socket.data.sessionId;
    if (sessionId === undefined) {
      return;
    }

    const timer = setInterval(() => {
      this.sessions.isActive(BigInt(sessionId)).then(
        (active) => {
          if (!active) {
            clearInterval(timer);
            onExpired();
            socket.disconnect(true);
          }
        },
        (error: unknown) => {
          // База недоступна: не рвём соединения всем сразу, проверим в следующий раз.
          this.logger.warn(`Не удалось проверить сессию: ${String(error)}`);
        },
      );
    }, this.checkEvery);
    timer.unref();
    socket.once("disconnect", () => clearInterval(timer));
  }
}

function fromApp(appUrl: string | undefined, headers: IncomingHttpHeaders) {
  const origin = appUrl ? URL.parse(appUrl)?.origin : undefined;
  if (!origin) {
    return false;
  }
  if (headers.origin !== undefined) {
    return headers.origin === origin;
  }
  // Socket.IO в браузере начинает с long-polling, а GET к своему сайту браузер шлёт без
  // Origin. Sec-Fetch-Site браузер ставит сам, и чужая страница его не подделает.
  return headers["sec-fetch-site"] === "same-origin";
}
