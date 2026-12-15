import type {
  BoardClientToServerEvents,
  BoardServerToClientEvents,
} from "@tabula/contracts/ws";
import type { Server, Socket } from "socket.io";

import type { SocketUserData } from "../../auth/socket-auth.js";

export type BoardServerSideEvents = {
  "board:update": (boardId: string, update: Uint8Array) => void;
  "board:awareness": (boardId: string, update: Uint8Array) => void;
};

export type BoardSocket = Socket<
  BoardClientToServerEvents,
  BoardServerToClientEvents,
  BoardServerSideEvents,
  SocketUserData
>;

export type BoardServer = Server<
  BoardClientToServerEvents,
  BoardServerToClientEvents,
  BoardServerSideEvents,
  SocketUserData
>;

export function boardChannel(boardId: string) {
  return `board:${boardId}`;
}
