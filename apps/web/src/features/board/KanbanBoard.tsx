// ============================================
// KanbanBoard — @dnd-kit powered drag & drop
// ============================================

import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Calendar, GripVertical, Plus } from "lucide-react";
import { cn } from "@taskflow/utils";
import type { ColumnDTO, TaskDTO } from "../../types/models";

const priorityColor: Record<string, string> = {
  low: "#0ea5e9",
  medium: "#d97706",
  high: "#ea580c",
  urgent: "#e11d48",
};

const formatShortDate = (iso: string | null): string | null => {
  if (!iso) return null;
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

interface KanbanBoardProps {
  columns: ColumnDTO[];
  tasks: TaskDTO[];
  onTaskClick: (task: TaskDTO) => void;
  onAddTask: (columnId: string) => void;
  onMoveTask: (taskId: string, columnId: string, position: number) => void;
  onAddColumn: () => void;
}

const KanbanBoard = ({
  columns,
  tasks,
  onTaskClick,
  onAddTask,
  onMoveTask,
  onAddColumn,
}: KanbanBoardProps) => {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  const tasksByColumn = useMemo(() => {
    const map: Record<string, TaskDTO[]> = {};
    columns.forEach((c) => {
      map[c.id] = [];
    });
    tasks.forEach((t) => {
      const arr = map[t.column_id];
      if (arr) arr.push(t);
    });
    Object.values(map).forEach((arr) => arr.sort((a, b) => a.position - b.position));
    return map;
  }, [columns, tasks]);

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = active.id as string;
    const overId = over.id as string;

    let targetColumnId: string;
    let position: number;

    const isColumn = columns.some((c) => c.id === overId);
    if (isColumn) {
      targetColumnId = overId;
      const colTasks = tasksByColumn[targetColumnId] || [];
      const last = colTasks[colTasks.length - 1];
      position = last ? last.position + 1000 : 1000;
    } else {
      const overTask = tasks.find((t) => t.id === overId);
      if (!overTask) return;
      targetColumnId = overTask.column_id;
      position = overTask.position;
    }

    onMoveTask(taskId, targetColumnId, position);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex h-full gap-4 overflow-x-auto px-6 pb-6">
        {columns.map((column) => (
          <Column
            key={column.id}
            column={column}
            tasks={tasksByColumn[column.id] || []}
            onTaskClick={onTaskClick}
            onAddTask={() => onAddTask(column.id)}
          />
        ))}

        <button
          onClick={onAddColumn}
          className="flex h-fit min-w-[280px] items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-surface-2/30 px-6 py-10 text-sm font-medium text-faint transition-all duration-200 hover:border-brand-300 hover:bg-brand-50/30 hover:text-brand-600"
        >
          <Plus className="h-4 w-4" /> Add column
        </button>
      </div>

      <DragOverlay>{activeTask && <TaskCard task={activeTask} isDragging />}</DragOverlay>
    </DndContext>
  );
};

interface ColumnProps {
  column: ColumnDTO;
  tasks: TaskDTO[];
  onTaskClick: (task: TaskDTO) => void;
  onAddTask: () => void;
}

const Column = ({ column, tasks, onTaskClick, onAddTask }: ColumnProps) => {
  const taskIds = useMemo(() => tasks.map((t) => t.id), [tasks]);

  return (
    <div className="flex min-w-[280px] max-w-[320px] flex-1 flex-col">
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-ink">{column.title}</h3>
          <span className="grid h-5 min-w-[20px] place-items-center rounded-full bg-surface-2 px-1.5 text-[10px] font-semibold tabular text-muted">
            {tasks.length}
          </span>
        </div>
        <button
          onClick={onAddTask}
          className="rounded-lg p-1 text-faint transition-colors hover:bg-surface-2 hover:text-brand-600"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <SortableContext items={taskIds} strategy={verticalListSortingStrategy} id={column.id}>
        <div className="flex flex-1 flex-col gap-2.5 rounded-2xl bg-surface-2/40 p-2.5">
          {tasks.map((task) => (
            <SortableTask key={task.id} task={task} onClick={() => onTaskClick(task)} />
          ))}

          {tasks.length === 0 && (
            <div className="flex flex-1 items-center justify-center py-10 text-xs text-faint">
              Drop tasks here
            </div>
          )}

          <button
            onClick={onAddTask}
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium text-faint transition-colors hover:bg-surface hover:text-ink"
          >
            <Plus className="h-3 w-3" /> New task
          </button>
        </div>
      </SortableContext>
    </div>
  );
};

const SortableTask = ({ task, onClick }: { task: TaskDTO; onClick: () => void }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes}>
      <TaskCard task={task} onClick={onClick} dragListeners={listeners} />
    </div>
  );
};

interface TaskCardProps {
  task: TaskDTO;
  onClick?: () => void;
  isDragging?: boolean;
  dragListeners?: Record<string, unknown>;
}

const TaskCard = ({ task, onClick, isDragging, dragListeners }: TaskCardProps) => {
  const dueLabel = formatShortDate(task.due_date);

  return (
    <div
      onClick={onClick}
      className={cn(
        "group cursor-pointer rounded-xl border border-line bg-surface p-3.5 text-left shadow-[var(--shadow-card)] transition-all duration-200",
        isDragging
          ? "rotate-[-2deg] scale-[1.04] shadow-[var(--shadow-lift)] ring-2 ring-brand-300"
          : "hover:shadow-[var(--shadow-soft)]",
      )}
    >
      <div className="flex items-start gap-2">
        <span
          {...(dragListeners || {})}
          className="mt-0.5 shrink-0 cursor-grab text-faint opacity-0 transition-opacity group-hover:opacity-100 active:cursor-grabbing"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-2">
            <span
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: priorityColor[task.priority] || "#94a3b8" }}
            />
            <p className="line-clamp-2 text-[13px] font-medium leading-snug text-ink">
              {task.title}
            </p>
          </div>

          {task.labels && task.labels.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {task.labels.slice(0, 3).map((lbl) => (
                <span
                  key={lbl.id}
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                  style={{ backgroundColor: `${lbl.color}1a`, color: lbl.color }}
                >
                  {lbl.name}
                </span>
              ))}
            </div>
          )}

          <div className="mt-2.5 flex items-center gap-2">
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize"
              style={{
                backgroundColor: `${priorityColor[task.priority] || "#94a3b8"}1a`,
                color: priorityColor[task.priority] || "#94a3b8",
              }}
            >
              {task.priority}
            </span>

            {dueLabel && (
              <span className="flex items-center gap-1 text-[10px] font-medium tabular text-faint">
                <Calendar className="h-3 w-3" /> {dueLabel}
              </span>
            )}

            {task.assignee_name && (
              <span
                title={task.assignee_name}
                className="ml-auto brand-gradient grid h-5 w-5 shrink-0 place-items-center rounded-full text-[9px] font-bold text-white ring-2 ring-surface"
              >
                {task.assignee_name.charAt(0)}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default KanbanBoard;
