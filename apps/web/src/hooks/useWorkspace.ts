// ============================================
// useWorkspace — aggregate tasks/members across ALL accessible boards
// ============================================

import { useEffect, useMemo, useState } from "react";
import { boardsApi } from "../services/endpoints";
import { useBoardStore } from "../stores/boardStore";
import type { BoardListItemDTO, MemberDTO, TaskDTO } from "../types/models";

export interface WorkspaceTask extends TaskDTO {
  board_title: string;
  board_color: string;
  status: string;
}

export interface WorkspaceMember extends MemberDTO {
  boards: string[];
}

interface WorkspaceData {
  boards: BoardListItemDTO[];
  tasks: WorkspaceTask[];
  members: WorkspaceMember[];
  loading: boolean;
}

export const useWorkspace = (): WorkspaceData => {
  const boards = useBoardStore((s) => s.boards);
  const boardsLoading = useBoardStore((s) => s.loading);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{
    tasks: WorkspaceTask[];
    memberMap: Map<string, WorkspaceMember>;
  }>({
    tasks: [],
    memberMap: new Map(),
  });

  useEffect(() => {
    if (boardsLoading) return;

    if (boards.length === 0) {
      setData({ tasks: [], memberMap: new Map() });
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    Promise.all(boards.map((b) => boardsApi.get(b.id).catch(() => null)))
      .then((details) => {
        if (cancelled) return;
        const allTasks: WorkspaceTask[] = [];
        const memberMap = new Map<string, WorkspaceMember>();

        details.forEach((detail) => {
          if (!detail) return;
          const colNameMap = new Map<string, string>();
          detail.columns.forEach((c) => colNameMap.set(c.id, c.title));

          detail.tasks.forEach((t) => {
            allTasks.push({
              ...t,
              board_title: detail.board.title,
              board_color: detail.board.color || "#2f8159",
              status: colNameMap.get(t.column_id) || "",
            });
          });

          detail.members.forEach((m) => {
            const existing = memberMap.get(m.id);
            if (existing) {
              existing.boards.push(detail.board.id);
            } else {
              memberMap.set(m.id, { ...m, boards: [detail.board.id] });
            }
          });
        });

        setData({ tasks: allTasks, memberMap });
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [boards, boardsLoading]);

  const members = useMemo(() => [...data.memberMap.values()], [data.memberMap]);

  return {
    boards,
    tasks: data.tasks,
    members,
    loading: boardsLoading || loading,
  };
};
