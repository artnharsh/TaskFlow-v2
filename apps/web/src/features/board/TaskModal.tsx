// ============================================
// TaskModal — Create / Edit task
// ============================================

import { useState, useEffect, type FormEvent } from "react";
import { Modal, Button, Input, Textarea } from "@taskflow/ui";
import type { MockTask, MockColumn, MockMember } from "../../lib/mockData";
import type { TaskPriority } from "@taskflow/types";

const PRIORITIES: { value: TaskPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  task: MockTask | null;
  defaultColumnId: string | null;
  columns: MockColumn[];
  members: MockMember[];
  onSave: (data: Partial<MockTask>) => void;
  onDelete?: (taskId: string) => void;
}

const TaskModal = ({ open, onClose, task, defaultColumnId, columns, members, onSave, onDelete }: TaskModalProps) => {
  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "medium" as TaskPriority,
    column_id: "",
    assignee_id: "",
    due_date: "",
  });

  useEffect(() => {
    if (open) {
      if (task) {
        setForm({
          title: task.title,
          description: task.description || "",
          priority: task.priority,
          column_id: task.column_id,
          assignee_id: task.assignee_id || "",
          due_date: task.due_date ? task.due_date.slice(0, 10) : "",
        });
      } else {
        setForm({
          title: "",
          description: "",
          priority: "medium",
          column_id: defaultColumnId || columns[0]?.id || "",
          assignee_id: "",
          due_date: "",
        });
      }
    }
  }, [open, task, defaultColumnId, columns]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    onSave({
      title: form.title,
      description: form.description || null,
      priority: form.priority,
      column_id: form.column_id,
      assignee_id: form.assignee_id || null,
      due_date: form.due_date ? new Date(form.due_date).toISOString() : null,
    });
  };

  return (
    <Modal open={open} onClose={onClose} title={task ? "Edit task" : "New task"}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Input
          label="Title"
          placeholder="Task title"
          autoFocus
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <Textarea
          label="Description"
          placeholder="Details (optional)"
          rows={3}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-muted">Priority</label>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
              className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-colors focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
            >
              {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-muted">Column</label>
            <select
              value={form.column_id}
              onChange={(e) => setForm({ ...form, column_id: e.target.value })}
              className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-colors focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
            >
              {columns.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-muted">Assignee</label>
            <select
              value={form.assignee_id}
              onChange={(e) => setForm({ ...form, assignee_id: e.target.value })}
              className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-colors focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
            >
              <option value="">Unassigned</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-muted">Due date</label>
            <input
              type="date"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-colors focus:border-brand-500/50 focus:ring-2 focus:ring-brand-500/15"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2">
          <div>
            {task && onDelete && (
              <Button type="button" variant="danger" onClick={() => onDelete(task.id)}>Delete</Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit">{task ? "Save changes" : "Create task"}</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default TaskModal;
