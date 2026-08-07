// ============================================
// Auth Store — Zustand (replaces AuthContext)
// ============================================

import { create } from "zustand";
import type { MockUser } from "../lib/mockData";
import { currentUser } from "../lib/mockData";
import { setToken, clearToken, getToken } from "../services/api";
import { connectSocket, disconnectSocket } from "../services/socket";

interface AuthState {
  user: MockUser | null;
  loading: boolean;

  // Actions
  init: () => void;
  login: (data: { email: string; password: string }) => Promise<MockUser>;
  register: (data: { name: string; email: string; password: string }) => Promise<MockUser>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,

  init: () => {
    const token = getToken();
    if (!token) {
      // Mock: auto-login as Alex for the boilerplate demo
      setToken("mock-jwt-token");
      set({ user: currentUser, loading: false });
      connectSocket();
      return;
    }
    // In production: call authApi.me() here
    set({ user: currentUser, loading: false });
    connectSocket();
  },

  login: async (_data) => {
    // Mock: always succeeds, returns the demo user
    await new Promise((r) => setTimeout(r, 600));
    setToken("mock-jwt-token");
    set({ user: currentUser });
    connectSocket();
    return currentUser;
  },

  register: async (_data) => {
    await new Promise((r) => setTimeout(r, 600));
    setToken("mock-jwt-token");
    set({ user: currentUser });
    connectSocket();
    return currentUser;
  },

  logout: () => {
    clearToken();
    disconnectSocket();
    set({ user: null });
  },
}));
