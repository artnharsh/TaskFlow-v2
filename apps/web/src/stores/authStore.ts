// ============================================
// Auth Store — Zustand (backed by /api/v1/auth & /users)
// ============================================

import { create } from "zustand";
import { clearToken, getRefreshToken, getToken, setTokens } from "../services/api";
import { authApi, usersApi } from "../services/endpoints";
import { connectSocket, disconnectSocket } from "../services/socket";
import type { UserDTO } from "../types/models";
import { useBoardDetailStore } from "./boardDetailStore";
import { useBoardStore } from "./boardStore";

interface AuthState {
  user: UserDTO | null;
  loading: boolean;

  init: () => Promise<void>;
  login: (data: { email: string; password: string }) => Promise<UserDTO>;
  register: (data: { name: string; email: string; password: string }) => Promise<UserDTO>;
  updateProfile: (data: { name?: string; avatar_url?: string | null }) => Promise<UserDTO>;
  changePassword: (data: { current_password: string; new_password: string }) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,

  init: async () => {
    const token = getToken();
    const refresh = getRefreshToken();
    if (!token && !refresh) {
      set({ user: null, loading: false });
      return;
    }

    try {
      const user = await authApi.me();
      set({ user, loading: false });
      connectSocket();
    } catch {
      clearToken();
      disconnectSocket();
      set({ user: null, loading: false });
    }
  },

  login: async (data) => {
    const res = await authApi.login(data);
    setTokens(res.tokens.access_token, res.tokens.refresh_token);
    set({ user: res.user, loading: false });
    connectSocket();
    return res.user;
  },

  register: async (data) => {
    const res = await authApi.register(data);
    setTokens(res.tokens.access_token, res.tokens.refresh_token);
    set({ user: res.user, loading: false });
    connectSocket();
    return res.user;
  },

  updateProfile: async (data) => {
    const updated = await usersApi.updateMe(data);
    set({ user: updated });
    return updated;
  },

  changePassword: async (data) => {
    await usersApi.changePassword(data);
  },

  logout: async () => {
    const refresh = getRefreshToken();
    if (refresh) {
      try {
        await authApi.logout(refresh);
      } catch {
        // Best-effort revocation; clear local session regardless
      }
    }
    clearToken();
    disconnectSocket();
    useBoardDetailStore.getState().clear();
    useBoardStore.getState().reset();
    set({ user: null });
  },
}));
