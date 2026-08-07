// ============================================
// Board Store — Zustand (replaces BoardsContext)
// ============================================

import { create } from "zustand";
import type { MockBoard } from "../lib/mockData";
import { boards as mockBoards, createBoard as mockCreateBoard } from "../lib/mockData";

interface BoardState {
  boards: MockBoard[];
  loading: boolean;

  // Actions
  fetchBoards: () => Promise<void>;
  createBoard: (data: { title: string; description?: string; color?: string }) => Promise<MockBoard>;
  removeBoard: (id: string) => void;
  updateBoardInList: (id: string, data: Partial<MockBoard>) => void;
}

export const useBoardStore = create<BoardState>((set) => ({
  boards: [],
  loading: true,

  fetchBoards: async () => {
    // Mock: instant
    await new Promise((r) => setTimeout(r, 300));
    set({ boards: [...mockBoards], loading: false });
  },

  createBoard: async (data) => {
    const board = mockCreateBoard(data);
    set((s) => ({ boards: [board, ...s.boards] }));
    return board;
  },

  removeBoard: (id) => {
    set((s) => ({ boards: s.boards.filter((b) => b.id !== id) }));
  },

  updateBoardInList: (id, data) => {
    set((s) => ({
      boards: s.boards.map((b) => (b.id === id ? { ...b, ...data } : b)),
    }));
  },
}));
