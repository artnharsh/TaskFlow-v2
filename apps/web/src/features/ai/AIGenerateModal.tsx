import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { Check, Loader2, Sparkles } from "lucide-react";
import { Button, Input, Modal, PriorityBadge, Select } from "@taskflow/ui";
import { aiApi } from "../../services/endpoints";
import { useBoardDetailStore } from "../../stores/boardDetailStore";
import type { AITaskSuggestionDTO, ColumnDTO } from "../../types/models";

const priorityColor = (p: string) => {
  const map: Record<string, string> = {
    low: "#0ea5e9",
    medium: "#d97706",
    high: "#ea580c",
    urgent: "#e11d48",
  };
  return map[p] || "#94a3b8";
};

interface AIGenerateModalProps {
  open: boolean;
  onClose: () => void;
  boardId: string;
  columns: ColumnDTO[];
  defaultColumnId?: string | null;
}

const AIGenerateModal = ({
  open,
  onClose,
  boardId,
  columns,
  defaultColumnId,
}: AIGenerateModalProps) => {
  const [goal, setGoal] = useState("");
  const [count, setCount] = useState(6);
  const [columnId, setColumnId] = useState(defaultColumnId || columns[0]?.id || "");
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<AITaskSuggestionDTO[] | null>(null);
  const store = useBoardDetailStore();

  useEffect(() => {
    if (open) {
      setGoal("");
      setSuggestions(null);
      setColumnId(defaultColumnId || columns[0]?.id || "");
    }
  }, [open, defaultColumnId, columns]);

  const generate = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!goal.trim()) return;
    setLoading(true);
    setSuggestions(null);
    try {
      const res = await aiApi.generate(boardId, {
        goal: goal.trim(),
        count,
        column_id: columnId || null,
      });
      setSuggestions(res.tasks);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI generation failed");
    } finally {
      setLoading(false);
    }
  };

  const addAll = async () => {
    if (!suggestions || !columnId) return;
    setLoading(true);
    try {
      for (const s of suggestions) {
        await store.addTask({
          title: s.title,
          description: s.description,
          priority: s.priority,
          column_id: columnId,
          source: "ai_generated",
        });
      }
      toast.success(`Added ${suggestions.length} tasks`);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add tasks");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-brand-500" /> AI Task Generator
        </span>
      }
      description="Describe a goal and let Gemini AI draft a backlog."
    >
      <form onSubmit={generate} className="space-y-4">
        <Input
          label="Project goal"
          placeholder="e.g. Build an e-commerce checkout flow"
          autoFocus
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Number of tasks"
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
          >
            {[4, 6, 8, 10].map((n) => (
              <option key={n} value={n}>
                {n} tasks
              </option>
            ))}
          </Select>
          <Select
            label="Add to column"
            value={columnId}
            onChange={(e) => setColumnId(e.target.value)}
          >
            {columns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </Select>
        </div>
        {!suggestions && (
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}{" "}
            Generate tasks
          </Button>
        )}
      </form>

      {loading && !suggestions && (
        <div className="mt-5 flex items-center justify-center gap-2 py-8 text-muted">
          <Loader2 className="h-5 w-5 animate-spin text-brand-500" /> Thinking with Gemini…
        </div>
      )}

      {suggestions && (
        <div className="mt-5 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-faint tabular">
            {suggestions.length} suggested tasks
          </p>
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
            {suggestions.map((t, i) => (
              <div key={i} className="card rounded-2xl p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium">{t.title}</p>
                  <PriorityBadge
                    priority={t.priority}
                    label={t.priority}
                    color={priorityColor(t.priority)}
                  />
                </div>
                {t.description && <p className="mt-1 text-xs text-muted">{t.description}</p>}
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => generate()} disabled={loading}>
              Regenerate
            </Button>
            <Button onClick={addAll} disabled={loading}>
              <Check className="h-4 w-4" /> Add all to{" "}
              {columns.find((c) => c.id === columnId)?.title}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default AIGenerateModal;
