// ============================================
// Board Detail Store — active board + Socket.IO realtime sync
// ============================================

import { create } from "zustand";
import { activityApi, boardsApi, columnsApi, labelsApi, tasksApi } from "../services/endpoints";
import { getSocket, joinBoardRoom, leaveBoardRoom } from "../services/socket";
import type {
  ActivityDTO,
  BoardDetailDTO,
  ColumnDTO,
  LabelDTO,
  MemberDTO,
  TaskDTO,
} from "../types/models";
import { useBoardStore } from "./boardStore";

let cleanupSocketListeners: (() => void) | null = null;

interface BoardDetailState {
  detail: BoardDetailDTO | null;
  activities: ActivityDTO[];
  loading: boolean;

  loadBoard: (boardId: string) => Promise<void>;
  clear: () => void;
  refreshActivity: (boardId: string) => Promise<void>;

  // Tasks
  addTask: (data: {
    title: string;
    description?: string | null;
    priority?: string;
    column_id: string;
    assignee_id?: string | null;
    due_date?: string | null;
    label_ids?: string[];
    source?: string;
  }) => Promise<TaskDTO | null>;
  updateTask: (
    taskId: string,
    data: {
      title?: string;
      description?: string | null;
      priority?: string;
      column_id?: string;
      assignee_id?: string | null;
      due_date?: string | null;
    },
  ) => Promise<void>;
  removeTask: (taskId: string) => Promise<void>;
  moveTask: (taskId: string, columnId: string, position: number) => Promise<void>;

  // Columns
  addColumn: (data: { title: string }) => Promise<void>;
  updateColumn: (columnId: string, data: { title: string }) => Promise<void>;
  removeColumn: (columnId: string) => Promise<void>;

  // Members
  addMember: (data: { email: string; role?: "admin" | "editor" | "viewer" }) => Promise<void>;
  updateMemberRole: (userId: string, role: "admin" | "editor" | "viewer") => Promise<void>;
  removeMember: (userId: string) => Promise<void>;

  // Labels
  createLabel: (data: { name: string; color: string }) => Promise<LabelDTO | null>;
  attachLabel: (taskId: string, label: LabelDTO) => Promise<void>;
  detachLabel: (taskId: string, labelId: string) => Promise<void>;
}

function attachBoardSocket(
  boardId: string,
  set: (
    fn: (state: BoardDetailState) => Partial<BoardDetailState>,
  ) => void,
) {
  if (cleanupSocketListeners) {
    cleanupSocketListeners();
    cleanupSocketListeners = null;
  }

  const socket = getSocket();
  joinBoardRoom(boardId);

  const onTaskCreated = (task: TaskDTO) => {
    if (task.board_id !== boardId) return;
    set((state) => {
      if (!state.detail) return {};
      const exists = state.detail.tasks.some((t) => t.id === task.id);
      if (exists) return {};
      return {
        detail: { ...state.detail, tasks: [...state.detail.tasks, task] },
      };
    });
  };

  const onTaskUpdated = (task: TaskDTO) => {
    if (task.board_id !== boardId) return;
    set((state) => {
      if (!state.detail) return {};
      return {
        detail: {
          ...state.detail,
          tasks: state.detail.tasks.map((t) => (t.id === task.id ? task : t)),
        },
      };
    });
  };

  const onTaskMoved = (payload: {
    id: string;
    board_id: string;
    column_id: string;
    position: number;
  }) => {
    if (payload.board_id !== boardId) return;
    set((state) => {
      if (!state.detail) return {};
      return {
        detail: {
          ...state.detail,
          tasks: state.detail.tasks.map((t) =>
            t.id === payload.id
              ? { ...t, column_id: payload.column_id, position: payload.position }
              : t,
          ),
        },
      };
    });
  };

  const onTaskDeleted = (payload: { id: string; board_id: string }) => {
    if (payload.board_id !== boardId) return;
    set((state) => {
      if (!state.detail) return {};
      return {
        detail: {
          ...state.detail,
          tasks: state.detail.tasks.filter((t) => t.id !== payload.id),
        },
      };
    });
  };

  const onColumnCreated = (col: ColumnDTO) => {
    if (col.board_id !== boardId) return;
    set((state) => {
      if (!state.detail) return {};
      if (state.detail.columns.some((c) => c.id === col.id)) return {};
      return {
        detail: { ...state.detail, columns: [...state.detail.columns, col] },
      };
    });
  };

  const onColumnUpdated = (col: ColumnDTO) => {
    if (col.board_id !== boardId) return;
    set((state) => {
      if (!state.detail) return {};
      return {
        detail: {
          ...state.detail,
          columns: state.detail.columns.map((c) => (c.id === col.id ? col : c)),
        },
      };
    });
  };

  const onColumnDeleted = (payload: { id: string; board_id: string }) => {
    if (payload.board_id !== boardId) return;
    set((state) => {
      if (!state.detail) return {};
      return {
        detail: {
          ...state.detail,
          columns: state.detail.columns.filter((c) => c.id !== payload.id),
          tasks: state.detail.tasks.filter((t) => t.column_id !== payload.id),
        },
      };
    });
  };

  const onMemberJoined = (payload: { board_id: string; user: MemberDTO }) => {
    if (payload.board_id !== boardId) return;
    set((state) => {
      if (!state.detail) return {};
      if (state.detail.members.some((m) => m.id === payload.user.id)) return {};
      return {
        detail: {
          ...state.detail,
          members: [...state.detail.members, payload.user],
        },
      };
    });
  };

  const onMemberLeft = (payload: { board_id: string; user_id: string }) => {
    if (payload.board_id !== boardId) return;
    set((state) => {
      if (!state.detail) return {};
      return {
        detail: {
          ...state.detail,
          members: state.detail.members.filter((m) => m.id !== payload.user_id),
        },
      };
    });
  };

  socket.on("task:created", onTaskCreated);
  socket.on("task:updated", onTaskUpdated);
  socket.on("task:moved", onTaskMoved);
  socket.on("task:deleted", onTaskDeleted);
  socket.on("column:created", onColumnCreated);
  socket.on("column:updated", onColumnUpdated);
  socket.on("column:deleted", onColumnDeleted);
  socket.on("member:joined", onMemberJoined);
  socket.on("member:left", onMemberLeft);

  cleanupSocketListeners = () => {
    leaveBoardRoom(boardId);
    socket.off("task:created", onTaskCreated);
    socket.off("task:updated", onTaskUpdated);
    socket.off("task:moved", onTaskMoved);
    socket.off("task:deleted", onTaskDeleted);
    socket.off("column:created", onColumnCreated);
    socket.off("column:updated", onColumnUpdated);
    socket.off("column:deleted", onColumnDeleted);
    socket.off("member:joined", onMemberJoined);
    socket.off("member:left", onMemberLeft);
  };
}

export const useBoardDetailStore = create<BoardDetailState>((set, get) => ({
  detail: null,
  activities: [],
  loading: true,

  loadBoard: async (boardId) => {
    set({ loading: true });
    try {
      const [detail, activities] = await Promise.all([
        boardsApi.get(boardId),
        activityApi.list(boardId).catch(() => []),
      ]);
      set({ detail, activities, loading: false });
      attachBoardSocket(boardId, set);
    } catch {
      set({ detail: null, activities: [], loading: false });
    }
  },

  clear: () => {
    if (cleanupSocketListeners) {
      cleanupSocketListeners();
      cleanupSocketListeners = null;
    }
    set({ detail: null, activities: [], loading: true });
  },

  refreshActivity: async (boardId) => {
    const activities = await activityApi.list(boardId);
    set({ activities });
  },

  addTask: async (data) => {
    const { detail } = get();
    if (!detail) return null;
    const task = await tasksApi.create(detail.board.id, data);
    set((s) => {
      if (!s.detail) return {};
      const tasks = s.detail.tasks.some((t) => t.id === task.id)
        ? s.detail.tasks
        : [...s.detail.tasks, task];
      useBoardStore
        .getState()
        .updateBoardInList(s.detail.board.id, { task_count: tasks.length });
      return { detail: { ...s.detail, tasks } };
    });
    return task;
  },

  updateTask: async (taskId, data) => {
    const { detail } = get();
    if (!detail) return;
    const updated = await tasksApi.update(taskId, data);
    set((s) => {
      if (!s.detail) return {};
      return {
        detail: {
          ...s.detail,
          tasks: s.detail.tasks.map((t) => (t.id === taskId ? updated : t)),
        },
      };
    });
  },

  removeTask: async (taskId) => {
    const { detail } = get();
    if (!detail) return;
    await tasksApi.delete(taskId);
    set((s) => {
      if (!s.detail) return {};
      const tasks = s.detail.tasks.filter((t) => t.id !== taskId);
      useBoardStore
        .getState()
        .updateBoardInList(s.detail.board.id, { task_count: tasks.length });
      return { detail: { ...s.detail, tasks } };
    });
  },

  moveTask: async (taskId, columnId, position) => {
    const { detail } = get();
    if (!detail) return;
    const prevTasks = detail.tasks;
    set({
      detail: {
        ...detail,
        tasks: detail.tasks.map((t) =>
          t.id === taskId ? { ...t, column_id: columnId, position } : t,
        ),
      },
    });
    try {
      const updated = await tasksApi.move(taskId, { column_id: columnId, position });
      set((s) => {
        if (!s.detail) return {};
        return {
          detail: {
            ...s.detail,
            tasks: s.detail.tasks.map((t) => (t.id === taskId ? updated : t)),
          },
        };
      });
    } catch (err) {
      set((s) => (s.detail ? { detail: { ...s.detail, tasks: prevTasks } } : {}));
      throw err;
    }
  },

  addColumn: async (data) => {
    const { detail } = get();
    if (!detail) return;
    const column = await columnsApi.create(detail.board.id, data);
    set((s) => {
      if (!s.detail) return {};
      const columns = s.detail.columns.some((c) => c.id === column.id)
        ? s.detail.columns
        : [...s.detail.columns, column];
      return { detail: { ...s.detail, columns } };
    });
  },

  updateColumn: async (columnId, data) => {
    const { detail } = get();
    if (!detail) return;
    const updated = await columnsApi.update(columnId, data);
    set((s) => {
      if (!s.detail) return {};
      return {
        detail: {
          ...s.detail,
          columns: s.detail.columns.map((c) => (c.id === columnId ? updated : c)),
        },
      };
    });
  },

  removeColumn: async (columnId) => {
    const { detail } = get();
    if (!detail) return;
    await columnsApi.delete(columnId);
    set((s) => {
      if (!s.detail) return {};
      return {
        detail: {
          ...s.detail,
          columns: s.detail.columns.filter((c) => c.id !== columnId),
          tasks: s.detail.tasks.filter((t) => t.column_id !== columnId),
        },
      };
    });
  },

  addMember: async (data) => {
    const { detail } = get();
    if (!detail) return;
    const member = await boardsApi.inviteMember(detail.board.id, data);
    set((s) => {
      if (!s.detail) return {};
      if (s.detail.members.some((m) => m.id === member.id)) return {};
      const members = [...s.detail.members, member];
      useBoardStore
        .getState()
        .updateBoardInList(s.detail.board.id, { member_count: members.length });
      return { detail: { ...s.detail, members } };
    });
  },

  updateMemberRole: async (userId, role) => {
    const { detail } = get();
    if (!detail) return;
    const updated = await boardsApi.updateMemberRole(detail.board.id, userId, role);
    set((s) => {
      if (!s.detail) return {};
      return {
        detail: {
          ...s.detail,
          members: s.detail.members.map((m) => (m.id === userId ? updated : m)),
        },
      };
    });
  },

  removeMember: async (userId) => {
    const { detail } = get();
    if (!detail) return;
    await boardsApi.removeMember(detail.board.id, userId);
    set((s) => {
      if (!s.detail) return {};
      const members = s.detail.members.filter((m) => m.id !== userId);
      useBoardStore
        .getState()
        .updateBoardInList(s.detail.board.id, { member_count: members.length });
      return { detail: { ...s.detail, members } };
    });
  },

  createLabel: async (data) => {
    const { detail } = get();
    if (!detail) return null;
    const label = await labelsApi.create(detail.board.id, data);
    set((s) => {
      if (!s.detail) return {};
      return { detail: { ...s.detail, labels: [...s.detail.labels, label] } };
    });
    return label;
  },

  attachLabel: async (taskId, label) => {
    const { detail } = get();
    if (!detail) return;
    await labelsApi.attach(taskId, label.id);
    set((s) => {
      if (!s.detail) return {};
      return {
        detail: {
          ...s.detail,
          tasks: s.detail.tasks.map((t) =>
            t.id === taskId && !t.labels.some((l) => l.id === label.id)
              ? { ...t, labels: [...t.labels, label] }
              : t,
          ),
        },
      };
    });
  },

  detachLabel: async (taskId, labelId) => {
    const { detail } = get();
    if (!detail) return;
    await labelsApi.detach(taskId, labelId);
    set((s) => {
      if (!s.detail) return {};
      return {
        detail: {
          ...s.detail,
          tasks: s.detail.tasks.map((t) =>
            t.id === taskId
              ? { ...t, labels: t.labels.filter((l) => l.id !== labelId) }
              : t,
          ),
        },
      };
    });
  },
}));
