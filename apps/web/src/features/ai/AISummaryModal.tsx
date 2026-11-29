import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  type LucideIcon,
} from "lucide-react";
import { Modal } from "@taskflow/ui";
import { aiApi } from "../../services/endpoints";
import type { AISummaryDTO } from "../../types/models";

interface AISummaryModalProps {
  open: boolean;
  onClose: () => void;
  boardId: string;
}

const Section = ({
  icon: Icon,
  title,
  items,
  color,
}: {
  icon: LucideIcon;
  title: string;
  items?: string[];
  color: string;
}) => {
  if (!items?.length) return null;
  return (
    <div>
      <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold" style={{ color }}>
        <Icon className="h-4 w-4" /> {title}
      </h4>
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2 text-sm text-muted">
            <span
              className="mt-1.5 h-1 w-1 shrink-0 rounded-full"
              style={{ backgroundColor: color }}
            />
            {it}
          </li>
        ))}
      </ul>
    </div>
  );
};

const AISummaryModal = ({ open, onClose, boardId }: AISummaryModalProps) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<AISummaryDTO | null>(null);

  useEffect(() => {
    if (!open || !boardId) return;
    let active = true;
    setSummary(null);
    setError(null);
    setLoading(true);
    aiApi
      .summary(boardId)
      .then((res) => {
        if (active) setSummary(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to summarize board");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, boardId]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        <span className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-brand-500" /> AI Sprint Summary
        </span>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-muted">
          <Loader2 className="h-5 w-5 animate-spin text-brand-500" /> Analyzing board with Gemini…
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-priority-urgent/20 bg-priority-urgent/5 p-4 text-sm text-priority-urgent">
          {error}
        </div>
      ) : summary ? (
        <div className="space-y-5">
          {summary.headline && (
            <p className="rounded-2xl border border-brand-500/15 bg-brand-50 p-4 text-sm leading-relaxed">
              {summary.headline}
            </p>
          )}
          <Section
            icon={CheckCircle2}
            title="Completed"
            items={summary.completed}
            color="#10b981"
          />
          <Section
            icon={Clock}
            title="In progress"
            items={summary.in_progress}
            color="#fbbf24"
          />
          <Section
            icon={AlertTriangle}
            title="Risks & blockers"
            items={summary.risks}
            color="#f43f5e"
          />
          <Section
            icon={ArrowRight}
            title="Recommendations"
            items={summary.recommendations}
            color="#818cf8"
          />
        </div>
      ) : null}
    </Modal>
  );
};

export default AISummaryModal;
