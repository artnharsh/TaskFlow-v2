// ============================================
// Socket.IO Service
// ============================================

import { io, type Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "@taskflow/types";
import { getToken } from "./api";

const URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:8000";

type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: TypedSocket | null = null;

export const getSocket = (): TypedSocket => {
  if (!socket) {
    socket = io(URL, {
      autoConnect: false,
      auth: { token: getToken() },
      transports: ["websocket"],
    }) as TypedSocket;
  }
  return socket;
};

export const connectSocket = (): TypedSocket => {
  const s = getSocket();
  s.auth = { token: getToken() };
  if (!s.connected) s.connect();
  return s;
};

export const disconnectSocket = (): void => {
  if (socket) socket.disconnect();
};
