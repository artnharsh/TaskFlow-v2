import { useState, useMemo, useCallback, useEffect } from "react";
import { useParams, Link, useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import { Sparkles, FileText, Users, Activity, Search, ChevronLeft, Plus } from "lucide-react";
import { Button, PromptDialog } from "@taskflow/ui";
import { cn } from "@taskflow/utils";
import { useBoardDetailStore } from "../stores/boardDetailStore";
import { useAuthStore } from "../stores/authStore";
import Topbar from "../layouts/Topbar";
import KanbanBoard from "../features/board/KanbanBoard";
import TaskModal from "../features/board/TaskModal";
import MembersModal from "../features/board/MembersModal";
import ActivityFeed from "../features/board/ActivityFeed";
import AIGenerateModal from "../features/ai/AIGenerateModal";
import AISummaryModal from "../features/ai/AISummaryModal";
import type { MockTask } from "../lib/mockData";

const PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

interface LayoutCtx { openCreateBoard?: () => void }

const BoardPage = () => {
  const { boardId } = useParams<{ boardId: string }>();
  const ctx = useOutletContext<LayoutCtx>() || {};
  const store = useBoardDetailStore();
  const user = useAuthStore((s) => s.user);

  // Modal states
  const [taskModal, setTaskModal] = useState<{ open: boolean; task: MockTask | null; columnId: string | null }>({ open: false, task: null, columnId: null });
  const [aiGen, setAiGen] = useState<{ open: boolean; columnId: string | null }>({ open: false, columnId: null });
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [addColumnOpen, setAddColumnOpen] = useState(false);

  // Filter states
  const [filterPriority, setFilterPriority] = useState("");
  const [filterAssignee, setFilterAssignee] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (boardId) store.loadBoard(boardId);
    return () => store.clear();
  }, [boardId]);

  const filteredTasks = useMemo(() => {
    if (!store.detail) return [];
    return store.detail.tasks.filter((t) => {
      if (filterPriority && t.priority !== filterPriority) return false;
      if (filterAssignee && t.assignee_id !== filterAssignee) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!t.title.toLowerCase().includes(q) && !(t.description || "").toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [store.detail, filterPriority, filterAssignee, search]);

  const canManage = true; // Demo: user is always owner

  if (store.loading) {
    return (
      <>
        <Topbar title="Loading…" onCreateBoard={ctx.openCreateBoard} />
        <div className="flex gap-4 px-6 pt-8">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex-1">
              <div className="skeleton mb-3 h-10 rounded-xl" />
              <div className="space-y-3">
                {[0, 1, 2].map((j) => <div key={j} className="skeleton h-24 rounded-2xl" />)}
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  if (!store.detail) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <p className="text-lg font-semibold">Couldn't load this board</p>
        <Link to="/dashboard"><Button variant="outline">Back to dashboard</Button></Link>
      </div>
    );
  }

  const board = store.detail.board;
  const columns = store.detail.columns;
  const members = store.detail.members;

  const actions = (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="ghost" onClick={() => setActivityOpen(true)} title="Activity">
        <Activity className="h-4 w-4" />
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setMembersOpen(true)} title="Members">
        <Users className="h-4 w-4" />
      </Button>
      <Button size="sm" variant="outline" onClick={() => setSummaryOpen(true)}>
        <FileText className="h-4 w-4" /> <span className="hidden lg:inline">Summary</span>
      </Button>
      <Button size="sm" onClick={() => setAiGen({ open: true, columnId: columns[0]?.id || null })}>
        <Sparkles className="h-4 w-4" /> <span className="hidden lg:inline">AI tasks</span>
      </Button>
    </div>
  );

  return (
    <>
      <Topbar
        title={
          <span className="flex items-center gap-2">
            <Link to="/dashboard" className="text-faint hover:text-ink md:hidden"><ChevronLeft className="h-4 w-4" /></Link>
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: board.color }} />
            {board.title}
          </span>
        }
        subtitle={board.description || undefined}
        actions={actions}
        onCreateBoard={ctx.openCreateBoard}
      />

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2.5 px-6 py-3.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks"
            className="h-9 w-52 rounded-full border border-line bg-surface pl-9 pr-4 text-xs shadow-[var(--shadow-card)] outline-none transition-all duration-200 focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15" />
        </div>
        <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)}
          className="h-9 rounded-full border border-line bg-surface px-4 text-xs shadow-[var(--shadow-card)] outline-none">
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
        <select value={filterAssignee} onChange={(e) => setFilterAssignee(e.target.value)}
          className="h-9 rounded-full border border-line bg-surface px-4 text-xs shadow-[var(--shadow-card)] outline-none">
          <option value="">All assignees</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        {(filterPriority || filterAssignee || search) && (
          <button onClick={() => { setFilterPriority(""); setFilterAssignee(""); setSearch(""); }}
            className="rounded-full px-3 py-1.5 text-xs font-medium text-faint transition-colors hover:bg-surface-2 hover:text-ink">Clear</button>
        )}
        <span className="ml-auto rounded-full bg-surface-2 px-3 py-1 text-xs font-medium tabular text-muted">{filteredTasks.length} tasks</span>
      </div>

      {/* Kanban board */}
      <div className="flex-1 overflow-hidden pt-4">
        <KanbanBoard
          columns={columns}
          tasks={filteredTasks}
          onTaskClick={(task) => setTaskModal({ open: true, task, columnId: task.column_id })}
          onAddTask={(columnId) => setTaskModal({ open: true, task: null, columnId })}
          onMoveTask={(taskId, columnId, position) => store.moveTask(taskId, columnId, position)}
          onAddColumn={() => setAddColumnOpen(true)}
        />
      </div>

      {/* ── Modals ── */}
      <TaskModal
        open={taskModal.open}
        onClose={() => setTaskModal({ open: false, task: null, columnId: null })}
        task={taskModal.task}
        defaultColumnId={taskModal.columnId}
        columns={columns}
        members={members}
        onSave={(data) => {
          if (taskModal.task) {
            store.updateTask(taskModal.task.id, data);
            toast.success("Task updated");
          } else {
            store.addTask({ ...data, column_id: taskModal.columnId || columns[0]?.id || "" });
            toast.success("Task created");
          }
          setTaskModal({ open: false, task: null, columnId: null });
        }}
        onDelete={(taskId) => {
          store.removeTask(taskId);
          toast.success("Task deleted");
          setTaskModal({ open: false, task: null, columnId: null });
        }}
      />

      <AIGenerateModal
        open={aiGen.open}
        onClose={() => setAiGen({ open: false, columnId: null })}
        boardId={boardId || ""}
        columns={columns}
        defaultColumnId={aiGen.columnId}
      />

      <AISummaryModal
        open={summaryOpen}
        onClose={() => setSummaryOpen(false)}
        boardId={boardId || ""}
      />

      <MembersModal
        open={membersOpen}
        onClose={() => setMembersOpen(false)}
        boardId={boardId || ""}
        members={members}
        canManage={canManage}
        ownerId={board.owner_id}
      />

      <ActivityFeed
        open={activityOpen}
        onClose={() => setActivityOpen(false)}
        boardId={boardId || ""}
      />

      <PromptDialog
        open={addColumnOpen}
        onClose={() => setAddColumnOpen(false)}
        title="Add column"
        description="Give your new column a name."
        label="Column name"
        placeholder="e.g. Backlog"
        submitLabel="Add column"
        onSubmit={(name) => {
          store.addColumn({ title: name });
          setAddColumnOpen(false);
        }}
      />
    </>
  );
};

export default BoardPage;
