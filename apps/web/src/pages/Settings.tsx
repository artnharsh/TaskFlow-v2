import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import {
  CheckSquare,
  Command,
  FolderKanban,
  LogOut,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Avatar, Button, Input } from "@taskflow/ui";
import { cn } from "@taskflow/utils";
import { useWorkspace } from "../hooks/useWorkspace";
import Topbar from "../layouts/Topbar";
import { useAuthStore } from "../stores/authStore";

interface LayoutCtx {
  openCreateBoard?: () => void;
}

const Switch = ({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className={cn(
      "relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200",
      checked ? "bg-brand-500" : "bg-elevated",
    )}
  >
    <span
      className={cn(
        "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-[var(--shadow-card)] transition-transform duration-200",
        checked ? "translate-x-[22px]" : "translate-x-0.5",
      )}
    />
  </button>
);

const Card = ({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) => (
  <section className="rounded-3xl border border-line bg-surface p-6 shadow-[var(--shadow-card)]">
    <h3 className="font-display text-sm font-semibold tracking-tight">{title}</h3>
    {description && <p className="mt-1 text-xs text-muted">{description}</p>}
    <div className="mt-5">{children}</div>
  </section>
);

const Settings = () => {
  const { user, updateProfile, changePassword, logout } = useAuthStore();
  const ctx = useOutletContext<LayoutCtx>() || {};
  const { boards, tasks, members } = useWorkspace();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const [reduceMotion, setReduceMotion] = useState(
    () => localStorage.getItem("pref-reduced-motion") === "true",
  );

  useEffect(() => {
    if (user?.name) setName(user.name);
  }, [user?.name]);

  useEffect(() => {
    (document.documentElement.dataset as Record<string, string>)["reduceMotion"] = reduceMotion
      ? "true"
      : "false";
    localStorage.setItem("pref-reduced-motion", String(reduceMotion));
  }, [reduceMotion]);

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Name must be at least 2 characters");
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({ name: name.trim() });
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }
    setSavingPw(true);
    try {
      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update password");
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <>
      <Topbar
        title="Settings"
        subtitle="Profile and preferences"
        onCreateBoard={ctx.openCreateBoard}
      />
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-5 px-6 py-8 md:px-8">
          <Card title="Profile" description="How you appear across your workspace.">
            <div className="mb-5 flex items-center gap-4">
              <Avatar
                name={user?.name}
                id={user?.id}
                src={user?.avatar_url}
                size="lg"
                className="h-16 w-16 text-lg"
              />
              <div className="min-w-0">
                <p className="font-display text-lg font-semibold tracking-tight">{user?.name}</p>
                <p className="truncate text-sm text-muted">{user?.email}</p>
              </div>
            </div>
            <form onSubmit={handleProfileSave} className="flex items-end gap-3">
              <div className="flex-1">
                <Input
                  label="Display name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <Button type="submit" loading={savingProfile}>
                Save
              </Button>
            </form>
          </Card>

          <Card title="Security" description="Update your account password.">
            <form onSubmit={handlePasswordChange} className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Current password"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <Input
                label="New password"
                type="password"
                required
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <div className="sm:col-span-2">
                <Button type="submit" variant="outline" loading={savingPw}>
                  Update password
                </Button>
              </div>
            </form>
          </Card>

          <Card title="Workspace" description="Your activity at a glance.">
            <div className="grid grid-cols-3 gap-3">
              <Metric icon={FolderKanban} label="Boards" value={boards.length} tint="#2f8159" />
              <Metric icon={CheckSquare} label="Tasks" value={tasks.length} tint="#0ea5e9" />
              <Metric icon={Users} label="People" value={members.length} tint="#10b981" />
            </div>
          </Card>

          <Card title="Preferences" description="Saved to this browser.">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-ink">Reduce motion</p>
                <p className="mt-0.5 text-xs text-muted">
                  Minimize animations and transitions across the app.
                </p>
              </div>
              <Switch checked={reduceMotion} onChange={setReduceMotion} />
            </div>
            <div className="mt-5 flex items-center justify-between gap-4 border-t pt-5">
              <div>
                <p className="text-sm font-medium text-ink">Command menu</p>
                <p className="mt-0.5 text-xs text-muted">
                  Jump anywhere, search boards, create tasks.
                </p>
              </div>
              <kbd className="flex items-center gap-0.5 rounded-md bg-surface-2 px-2 py-1 text-[11px] font-semibold text-muted">
                <Command className="h-3 w-3" />K
              </kbd>
            </div>
          </Card>

          <Card title="About">
            <div className="flex items-center gap-3">
              <div className="brand-gradient flex h-10 w-10 items-center justify-center rounded-2xl shadow-[var(--shadow-brand)]">
                <Zap className="h-5 w-5 fill-white text-white" />
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">Flowboard</p>
                <p className="text-xs text-muted">AI-powered Kanban · Light theme</p>
              </div>
            </div>
          </Card>

          <Card title="Account" description="Manage your session.">
            <Button
              variant="danger"
              onClick={async () => {
                await logout();
                navigate("/login");
              }}
            >
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
          </Card>
        </div>
      </div>
    </>
  );
};

const Metric = ({
  icon: Icon,
  label,
  value,
  tint,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  tint: string;
}) => (
  <div className="rounded-2xl bg-surface-2/60 p-4">
    <div
      className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl"
      style={{ backgroundColor: `${tint}1a`, color: tint }}
    >
      <Icon className="h-4 w-4" />
    </div>
    <p className="font-display text-2xl font-semibold tracking-tight tabular text-ink">{value}</p>
    <p className="mt-0.5 text-xs text-muted">{label}</p>
  </div>
);

export default Settings;
