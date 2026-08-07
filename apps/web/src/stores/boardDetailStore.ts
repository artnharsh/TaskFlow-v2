// ============================================
// Board Detail Store — active board state
// ============================================

import { create } from "zustand";
import type { MockBoardDetail, MockTask, MockColumn, MockMember } from "../lib/mockData";
import {
  getBoardDetail,
  createTask as mockCreateTask,
  updateTask as mockUpdateTask,
  createColumn as mockCreateColumn,
  addMember as mockAddMember,
  activitiesFor,
  type MockActivity,
} from "../lib/mockData";

interface BoardDetailState {
  detail: MockBoardDetail | null;
  activities: MockActivity[];
  loading: boolean;

  // Actions
  loadBoard: (boardId: string) => Promise<void>;
  clear: () => void;

  // Tasks
  addTask: (data: Partial<MockTask>) => MockTask | null;
  updateTask: (taskId: string, data: Partial<MockTask>) => void;
  removeTask: (taskId: string) => void;
  moveTask: (taskId: string, columnId: string, position: number) => void;

  // Columns
  addColumn: (data: { title: string }) => void;
  updateColumn: (columnId: string, data: Partial<MockColumn>) => void;
  removeColumn: (columnId: string) => void;

  // Members
  addMember: (data: { email: string; role?: string }) => void;
  removeMember: (userId: string) => void;
}

export const useBoardDetailStore = create<BoardDetailState>((set, get) => ({
  detail: null,
  activities: [],
  loading: true,

  loadBoard: async (boardId) => {
    set({ loading: true });
    await new Promise((r) => setTimeout(r, 200));
    const detail = getBoardDetail(boardId);
    const activities = activitiesFor(boardId);
    set({ detail, activities, loading: false });
  },

  clear: () => set({ detail: null, activities: [], loading: true }),

  addTask: (data) => {
    const { detail } = get();
    if (!detail) return null;
    const task = mockCreateTask(detail.board.id, data);
    set({ detail: { ...detail, tasks: [...detail.tasks, task] } });
    return task;
  },

  updateTask: (taskId, data) => {
    const { detail } = get();
    if (!detail) return;
    const updated = mockUpdateTask(detail.board.id, taskId, data);
    set({
      detail: {
        ...detail,
        tasks: detail.tasks.map((t) => (t.id === taskId ? { ...t, ...updated } : t)),
      },
    });
  },

  removeTask: (taskId) => {
    const { detail } = get();
    if (!detail) return;
    set({ detail: { ...detail, tasks: detail.tasks.filter((t) => t.id !== taskId) } });
  },

  moveTask: (taskId, columnId, position) => {
    const { detail } = get();
    if (!detail) return;
    set({
      detail: {
        ...detail,
        tasks: detail.tasks.map((t) =>
          t.id === taskId ? { ...t, column_id: columnId, position } : t,
        ),
      },
    });
  },

  addColumn: (data) => {
    const { detail } = get();
    if (!detail) return;
    const column = mockCreateColumn(detail.board.id, data);
    set({ detail: { ...detail, columns: [...detail.columns, column] } });
  },

  updateColumn: (columnId, data) => {
    const { detail } = get();
    if (!detail) return;
    set({
      detail: {
        ...detail,
        columns: detail.columns.map((c) =>
          c.id === columnId ? { ...c, ...data } : c,
        ),
      },
    });
  },

  removeColumn: (columnId) => {
    const { detail } = get();
    if (!detail) return;
    set({
      detail: {
        ...detail,
        columns: detail.columns.filter((c) => c.id !== columnId),
        tasks: detail.tasks.filter((t) => t.column_id !== columnId),
      },
    });
  },

  addMember: (data) => {
    const { detail } = get();
    if (!detail) return;
    const member = mockAddMember(data);
    if (detail.members.some((m) => m.id === member.id)) return;
    set({ detail: { ...detail, members: [...detail.members, member] } });
  },

  removeMember: (userId) => {
    const { detail } = get();
    if (!detail) return;
    set({ detail: { ...detail, members: detail.members.filter((m) => m.id !== userId) } });
  },
}));
