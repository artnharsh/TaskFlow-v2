// ============================================
// Board Store — Zustand (backed by /api/v1/boards)
// ============================================

import { create } from "zustand";
import { boardsApi } from "../services/endpoints";
import type { BoardListItemDTO } from "../types/models";

interface BoardState {
  boards: BoardListItemDTO[];
  loading: boolean;

  fetchBoards: () => Promise<void>;
  createBoard: (data: {
    title: string;
    description?: string;
    color?: string;
  }) => Promise<BoardListItemDTO>;
  removeBoard: (id: string) => Promise<void>;
  updateBoardInList: (id: string, data: Partial<BoardListItemDTO>) => void;
  reset: () => void;
}

export const useBoardStore = create<BoardState>((set) => ({
  boards: [],
  loading: true,

  fetchBoards: async () => {
    set({ loading: true });
    try {
      const boards = await boardsApi.list();
      set({ boards, loading: false });
    } catch {
      set({ boards: [], loading: false });
    }
  },

  createBoard: async (data) => {
    const detail = await boardsApi.create(data);
    set((s) => ({ boards: [detail.board, ...s.boards] }));
    return detail.board;
  },

  removeBoard: async (id) => {
    await boardsApi.delete(id);
    set((s) => ({ boards: s.boards.filter((b) => b.id !== id) }));
  },

  updateBoardInList: (id, data) => {
    set((s) => ({
      boards: s.boards.map((b) => (b.id === id ? { ...b, ...data } : b)),
    }));
  },

  reset: () => set({ boards: [], loading: true }),
}));
