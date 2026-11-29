// ============================================
// TaskModal — Create / Edit task + Labels + Comments
// ============================================

import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { MessageSquare, Plus, Send, Tag, Trash2 } from "lucide-react";
import { Button, Input, Modal, Textarea } from "@taskflow/ui";
import { relativeTime } from "@taskflow/utils";
import type { TaskPriority } from "@taskflow/types";
import { tasksApi } from "../../services/endpoints";
import { useAuthStore } from "../../stores/authStore";
import { useBoardDetailStore } from "../../stores/boardDetailStore";
import type { ColumnDTO, CommentDTO, LabelDTO, MemberDTO, TaskDTO } from "../../types/models";

const PRIORITIES: { value: TaskPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export interface TaskFormPayload {
  title: string;
  description: string | null;
  priority: TaskPriority;
  column_id: string;
  assignee_id: string | null;
  due_date: string | null;
}

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  task: TaskDTO | null;
  defaultColumnId: string | null;
  columns: ColumnDTO[];
  members: MemberDTO[];
  labels: LabelDTO[];
  canEdit?: boolean;
  onSave: (data: TaskFormPayload) => Promise<void> | void;
  onDelete?: (taskId: string) => Promise<void> | void;
}

const TaskModal = ({
  open,
  onClose,
  task,
  defaultColumnId,
  columns,
  members,
  labels,
  canEdit = true,
  onSave,
  onDelete,
}: TaskModalProps) => {
  const user = useAuthStore((s) => s.user);
  const store = useBoardDetailStore();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "medium" as TaskPriority,
    column_id: "",
    assignee_id: "",
    due_date: "",
  });

  const [comments, setComments] = useState<CommentDTO[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentBody, setCommentBody] = useState("");
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState("#2f8159");

  // Keep live task labels synchronized with store updates
  const liveTask = task
    ? store.detail?.tasks.find((t) => t.id === task.id) || task
    : null;
  const activeLabelIds = new Set((liveTask?.labels || []).map((l) => l.id));

  useEffect(() => {
    if (!open) return;
    if (task) {
      setForm({
        title: task.title,
        description: task.description || "",
        priority: task.priority,
        column_id: task.column_id,
        assignee_id: task.assignee_id || "",
        due_date: task.due_date ? task.due_date.slice(0, 10) : "",
      });
      setCommentsLoading(true);
      tasksApi
        .listComments(task.id)
        .then((list) => setComments(list))
        .catch(() => setComments([]))
        .finally(() => setCommentsLoading(false));
    } else {
      setForm({
        title: "",
        description: "",
        priority: "medium",
        column_id: defaultColumnId || columns[0]?.id || "",
        assignee_id: "",
        due_date: "",
      });
      setComments([]);
    }
    setCommentBody("");
    setNewLabelName("");
  }, [open, task, defaultColumnId, columns]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !canEdit) return;
    setSaving(true);
    try {
      await onSave({
        title: form.title.trim(),
        description: form.description || null,
        priority: form.priority,
        column_id: form.column_id,
        assignee_id: form.assignee_id || null,
        due_date: form.due_date ? new Date(form.due_date).toISOString() : null,
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleLabel = async (label: LabelDTO) => {
    if (!liveTask || !canEdit) return;
    try {
      if (activeLabelIds.has(label.id)) {
        await store.detachLabel(liveTask.id, label.id);
      } else {
        await store.attachLabel(liveTask.id, label);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update label");
    }
  };

  const handleCreateLabel = async () => {
    if (!newLabelName.trim() || !canEdit) return;
    try {
      const created = await store.createLabel({
        name: newLabelName.trim(),
        color: newLabelColor,
      });
      if (created && liveTask) {
        await store.attachLabel(liveTask.id, created);
      }
      setNewLabelName("");
      toast.success("Label created");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create label");
    }
  };

  const handleAddComment = async () => {
    if (!task || !commentBody.trim()) return;
    try {
      const created = await tasksApi.createComment(task.id, { body: commentBody.trim() });
      setComments((prev) => [...prev, created]);
      setCommentBody("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to post comment");
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    try {
      await tasksApi.deleteComment(commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete comment");
    }
  };

  return (
    <Modal open={open} onClose={onClose} size="lg" title={task ? "Edit task" : "New task"}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Title"
          placeholder="Task title"
          autoFocus
          required
          disabled={!canEdit}
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <Textarea
          label="Description"
          placeholder="Details (optional)"
          rows={3}
          disabled={!canEdit}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-muted">Priority</label>
            <select
              disabled={!canEdit}
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
              className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-colors focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
            >
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-muted">Column</label>
            <select
              disabled={!canEdit}
              value={form.column_id}
              onChange={(e) => setForm({ ...form, column_id: e.target.value })}
              className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-colors focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
            >
              {columns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-muted">Assignee</label>
            <select
              disabled={!canEdit}
              value={form.assignee_id}
              onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}
              className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-colors focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-muted">Due date</label>
            <input
              type="date"
              disabled={!canEdit}
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-colors focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
            />
          </div>
        </div>

        {task && (
          <div className="space-y-2 border-t pt-3">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted">
              <Tag className="h-3.5 w-3.5" /> Labels
            </p>
            <div className="flex flex-wrap gap-1.5">
              {labels.map((lbl) => {
                const active = activeLabelIds.has(lbl.id);
                return (
                  <button
                    key={lbl.id}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => toggleLabel(lbl)}
                    className="rounded-full px-2.5 py-1 text-xs font-medium transition-all"
                    style={{
                      backgroundColor: active ? lbl.color : `${lbl.color}1a`,
                      color: active ? "#ffffff" : lbl.color,
                    }}
                  >
                    {lbl.name}
                  </button>
                );
              })}
              {canEdit && (
                <div className="flex items-center gap-1">
                  <input
                    type="color"
                    value={newLabelColor}
                    onChange={(e) => setNewLabelColor(e.target.value)}
                    className="h-7 w-7 cursor-pointer rounded-full border border-line bg-transparent p-0.5"
                    title="Label color"
                  />
                  <input
                    type="text"
                    value={newLabelName}
                    onChange={(e) => setNewLabelName(e.target.value)}
                    placeholder="New label"
                    className="h-7 w-24 rounded-full border border-line bg-surface px-2.5 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCreateLabel}
                    className="grid h-7 w-7 place-items-center rounded-full border border-line text-muted hover:text-brand-600"
                    title="Add label"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-2">
          <div>
            {task && onDelete && canEdit && (
              <Button type="button" variant="danger" onClick={() => onDelete(task.id)}>
                Delete
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>
              {canEdit ? "Cancel" : "Close"}
            </Button>
            {canEdit && (
              <Button type="submit" loading={saving}>
                {task ? "Save changes" : "Create task"}
              </Button>
            )}
          </div>
        </div>
      </form>

      {task && (
        <div className="mt-5 space-y-3 border-t pt-4">
          <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-faint">
            <MessageSquare className="h-3.5 w-3.5" /> Comments ({comments.length})
          </h4>
          <div className="max-h-40 space-y-2 overflow-y-auto">
            {commentsLoading ? (
              <p className="text-xs text-faint">Loading comments…</p>
            ) : comments.length === 0 ? (
              <p className="text-xs text-faint">No comments yet.</p>
            ) : (
              comments.map((c) => (
                <div
                  key={c.id}
                  className="flex items-start justify-between gap-2 rounded-xl bg-surface-2/60 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink">
                      {c.author_name || "Teammate"}{" "}
                      <span className="font-normal text-faint">
                        · {relativeTime(c.created_at)}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted">{c.body}</p>
                  </div>
                  {c.author_id === user?.id && (
                    <button
                      type="button"
                      onClick={() => handleDeleteComment(c.id)}
                      className="rounded p-1 text-faint hover:text-priority-urgent"
                      title="Delete comment"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleAddComment();
                }
              }}
              placeholder="Write a comment…"
              className="h-9 flex-1 rounded-xl border border-line bg-surface px-3 text-xs outline-none focus:border-brand-500/50"
            />
            <Button type="button" size="sm" onClick={handleAddComment}>
              <Send className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default TaskModal;
