// ============================================
// useWorkspace — aggregate tasks/members across ALL boards
//
// In the real backend this would be a single API call.
// For mock mode, we pull every board detail and merge.
// ============================================

import { useState, useEffect, useMemo } from "react";
import {
  boards as allBoards,
  getBoardDetail,
  currentUser,
  type MockTask,
  type MockMember,
  type MockBoard,
} from "../lib/mockData";

interface WorkspaceTask extends MockTask {
  board_title: string;
  board_color: string;
  status: string;
}

interface WorkspaceMember extends MockMember {
  boards: string[];
}

interface WorkspaceData {
  boards: MockBoard[];
  tasks: WorkspaceTask[];
  members: WorkspaceMember[];
  loading: boolean;
}

const DONE_COLUMN_TITLES = ["done", "completed", "finished"];

export const useWorkspace = (): WorkspaceData => {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ tasks: WorkspaceTask[]; memberMap: Map<string, WorkspaceMember> }>({
    tasks: [],
    memberMap: new Map(),
  });

  useEffect(() => {
    // Simulate async fetch
    const timer = setTimeout(() => {
      const allTasks: WorkspaceTask[] = [];
      const memberMap = new Map<string, WorkspaceMember>();

      allBoards.forEach((board) => {
        const detail = getBoardDetail(board.id);
        // Build column-id → title lookup
        const colNameMap = new Map<string, string>();
        detail.columns.forEach((c) => colNameMap.set(c.id, c.title));

        detail.tasks.forEach((t) => {
          const colTitle = colNameMap.get(t.column_id) || "";
          allTasks.push({
            ...t,
            board_title: board.title,
            board_color: board.color,
            status: colTitle,
          });
        });

        detail.members.forEach((m) => {
          const existing = memberMap.get(m.id);
          if (existing) {
            existing.boards.push(board.id);
          } else {
            memberMap.set(m.id, { ...m, boards: [board.id] });
          }
        });
      });

      setData({ tasks: allTasks, memberMap });
      setLoading(false);
    }, 200);

    return () => clearTimeout(timer);
  }, []);

  const members = useMemo(() => [...data.memberMap.values()], [data.memberMap]);

  return {
    boards: allBoards,
    tasks: data.tasks,
    members,
    loading,
  };
};
