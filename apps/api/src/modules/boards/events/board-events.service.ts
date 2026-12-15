import { Injectable } from "@nestjs/common";
import type { BoardRole } from "@tabula/contracts/common";
import type {
  BoardEventsClientToServerEvents,
  BoardEventsServerToClientEvents,
} from "@tabula/contracts/ws";
import type { Namespace } from "socket.io";

import type { SocketUserData } from "../../auth/socket-auth.js";

export type EventsNamespace = Namespace<
  BoardEventsClientToServerEvents,
  BoardEventsServerToClientEvents,
  Record<string, never>,
  SocketUserData
>;
type EventName = keyof BoardEventsServerToClientEvents;

export const boardEventsChannel = (boardId: string) => `board:${boardId}`;

@Injectable()
export class BoardEventsService {
  private namespace: EventsNamespace | undefined;

  attach(namespace: EventsNamespace) {
    this.namespace = namespace;
  }

  emit<E extends EventName>(
    boardId: string,
    event: E,
    ...payload: Parameters<BoardEventsServerToClientEvents[E]>
  ) {
    this.namespace?.to(boardEventsChannel(boardId)).emit(event, ...payload);
  }

  async notifyAccessChanged(
    boardId: string,
    userId: number,
    role: BoardRole | null,
  ) {
    const sockets =
      (await this.namespace?.in(boardEventsChannel(boardId)).fetchSockets()) ??
      [];
    for (const socket of sockets) {
      if (socket.data.user.id === userId) {
        socket.emit("access:changed", { boardId, role });
        if (role === null) {
          socket.leave(boardEventsChannel(boardId));
        }
      }
    }
  }

  notifyBoardDeleted(boardId: string) {
    const channel = boardEventsChannel(boardId);
    this.namespace?.to(channel).emit("access:changed", { boardId, role: null });
    this.namespace?.in(channel).socketsLeave(channel);
  }
}
