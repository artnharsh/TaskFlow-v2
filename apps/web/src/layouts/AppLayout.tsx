// ============================================
// AppLayout — Sidebar + Main content area
// ============================================

import { useState, useCallback, useEffect } from "react";
import { Outlet } from "react-router-dom";
import { cn } from "@taskflow/utils";
import { useBoardStore } from "../stores/boardStore";
import { useUIStore } from "../stores/uiStore";
import Sidebar from "./Sidebar";
import CreateBoardModal from "../features/board/CreateBoardModal";
import CommandMenu from "../features/command/CommandMenu";

const AppLayout = () => {
  const [createOpen, setCreateOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const fetchBoards = useBoardStore((s) => s.fetchBoards);

  useEffect(() => {
    fetchBoards();
  }, [fetchBoards]);

  const openCreateBoard = useCallback(() => setCreateOpen(true), []);
  const openCommand = useCallback(() => setCommandOpen(true), []);

  // Global ⌘K / Ctrl+K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <div className="h-screen overflow-hidden">
        <Sidebar
          collapsed={collapsed}
          onToggle={toggleSidebar}
          onCreateBoard={openCreateBoard}
          onCommand={openCommand}
        />
        <main
          className={cn(
            "flex h-screen min-w-0 flex-col overflow-hidden transition-[padding] duration-300 ease-[var(--ease-spring)]",
            collapsed ? "md:pl-[92px]" : "md:pl-[280px]",
          )}
        >
          <Outlet context={{ openCreateBoard, openCommand }} />
        </main>
      </div>

      <CreateBoardModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <CommandMenu
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onCreateBoard={() => {
          setCommandOpen(false);
          setCreateOpen(true);
        }}
      />
    </>
  );
};

export default AppLayout;
