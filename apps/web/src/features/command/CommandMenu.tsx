import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Calendar,
  CheckSquare,
  CornerDownLeft,
  LayoutDashboard,
  LayoutGrid,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { cn } from "@taskflow/utils";
import { searchApi } from "../../services/endpoints";
import { useBoardStore } from "../../stores/boardStore";
import type { SearchResponseDTO } from "../../types/models";

interface CommandItem {
  id: string;
  label: string;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  color?: string;
  onSelect: () => void;
}

interface CommandMenuProps {
  open: boolean;
  onClose: () => void;
  onCreateBoard: () => void;
}

const CommandMenu = ({ open, onClose, onCreateBoard }: CommandMenuProps) => {
  const boards = useBoardStore((s) => s.boards);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [searchResults, setSearchResults] = useState<SearchResponseDTO | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
      setSearchResults(null);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!open || trimmed.length < 2) {
      setSearchResults(null);
      return;
    }
    const timer = setTimeout(() => {
      searchApi
        .search(trimmed)
        .then((res) => setSearchResults(res))
        .catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [open, query]);

  const items: CommandItem[] = useMemo(() => {
    const actions: CommandItem[] = [
      { id: "create", label: "Create new board", icon: Plus, onSelect: onCreateBoard },
      {
        id: "dashboard",
        label: "Go to dashboard",
        icon: LayoutDashboard,
        onSelect: () => navigate("/dashboard"),
      },
      {
        id: "my-tasks",
        label: "Go to My Tasks",
        icon: CheckSquare,
        onSelect: () => navigate("/my-tasks"),
      },
      {
        id: "calendar",
        label: "Go to Calendar",
        icon: Calendar,
        onSelect: () => navigate("/calendar"),
      },
      { id: "team", label: "Go to Team", icon: Users, onSelect: () => navigate("/team") },
      {
        id: "settings",
        label: "Go to Settings",
        icon: Settings,
        onSelect: () => navigate("/settings"),
      },
    ];
    const boardItems: CommandItem[] = boards.map((b) => ({
      id: `board-${b.id}`,
      label: b.title,
      sub: "Board",
      icon: LayoutGrid,
      color: b.color || undefined,
      onSelect: () => navigate(`/board/${b.id}`),
    }));
    const all = [...actions, ...boardItems];
    if (!query.trim()) return all;

    const q = query.toLowerCase();
    const localMatches = all.filter((i) => i.label.toLowerCase().includes(q));
    const taskHits: CommandItem[] = (searchResults?.tasks || []).map((t) => ({
      id: `task-${t.id}`,
      label: t.title,
      sub: t.board_title ? `Task · ${t.board_title}` : "Task",
      icon: CheckSquare,
      onSelect: () => navigate(`/board/${t.board_id}`),
    }));
    const commentHits: CommandItem[] = (searchResults?.comments || []).map((c) => ({
      id: `comment-${c.id}`,
      label: c.body.slice(0, 72),
      sub: c.task_title ? `Comment on ${c.task_title}` : "Comment",
      icon: MessageSquare,
      onSelect: () => navigate(`/board/${c.board_id}`),
    }));

    return [...localMatches, ...taskHits, ...commentHits];
  }, [boards, query, navigate, onCreateBoard, searchResults]);

  const run = (item?: CommandItem) => {
    onClose();
    item?.onSelect?.();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, Math.max(0, items.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      run(items[active]);
    } else if (e.key === "Escape") {
      onClose();
    }
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="fixed inset-0 bg-ink/35 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            className="card relative z-10 w-full max-w-xl overflow-hidden rounded-3xl shadow-[var(--shadow-lift)]"
            initial={{ opacity: 0, scale: 0.98, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex items-center gap-3 border-b px-4">
              <Search className="h-4 w-4 text-faint" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                placeholder="Search boards, tasks, comments, or run a command…"
                className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-faint"
              />
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {items.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-faint">No results</p>
              ) : (
                items.map((item, i) => (
                  <button
                    key={item.id}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => run(item)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                      active === i ? "bg-brand-50 text-brand-700" : "text-muted",
                    )}
                  >
                    {item.color ? (
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                    ) : (
                      <item.icon className="h-4 w-4 shrink-0" />
                    )}
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.sub && <span className="text-[11px] text-faint">{item.sub}</span>}
                    {active === i && <CornerDownLeft className="h-3.5 w-3.5 text-faint" />}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default CommandMenu;
