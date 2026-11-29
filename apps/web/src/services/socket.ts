// ============================================
// Socket.IO Service
// ============================================

import { io, type Socket } from "socket.io-client";
import { getToken } from "./api";

const URL = import.meta.env.VITE_SOCKET_URL || "http://localhost:8000";

let socket: Socket | null = null;

export const getSocket = (): Socket => {
  if (!socket) {
    socket = io(URL, {
      autoConnect: false,
      auth: { token: getToken() },
      transports: ["websocket", "polling"],
    });
  }
  return socket;
};

export const connectSocket = (): Socket | null => {
  const token = getToken();
  if (!token) return null;
  const s = getSocket();
  s.auth = { token };
  if (!s.connected) s.connect();
  return s;
};

export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const joinBoardRoom = (boardId: string): void => {
  const s = connectSocket();
  if (s) s.emit("board:join", boardId);
};

export const leaveBoardRoom = (boardId: string): void => {
  if (socket?.connected) {
    socket.emit("board:leave", boardId);
  }
};
