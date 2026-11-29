import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { UserPlus, X } from "lucide-react";
import { Avatar, Button, Input, Modal } from "@taskflow/ui";
import { useBoardDetailStore } from "../../stores/boardDetailStore";
import type { MemberDTO } from "../../types/models";

interface MembersModalProps {
  open: boolean;
  onClose: () => void;
  members: MemberDTO[];
  canManage: boolean;
  ownerId?: string;
}

type InviteRole = "admin" | "editor" | "viewer";

const MembersModal = ({ open, onClose, members, canManage, ownerId }: MembersModalProps) => {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<InviteRole>("editor");
  const [loading, setLoading] = useState(false);
  const store = useBoardDetailStore();

  const invite = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      await store.addMember({ email: email.trim(), role });
      toast.success("Member added");
      setEmail("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not invite member");
    } finally {
      setLoading(false);
    }
  };

  const changeRole = async (userId: string, newRole: InviteRole) => {
    try {
      await store.updateMemberRole(userId, newRole);
      toast.success("Role updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update role");
    }
  };

  const remove = async (userId: string) => {
    try {
      await store.removeMember(userId);
      toast.success("Member removed");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove member");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Members"
      description="Invite teammates to collaborate in real time."
    >
      {canManage && (
        <form onSubmit={invite} className="mb-5 flex gap-2">
          <Input
            placeholder="teammate@company.com"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as InviteRole)}
            className="h-10 rounded-xl border border-line bg-surface px-2.5 text-xs font-medium capitalize outline-none"
          >
            <option value="editor">Editor</option>
            <option value="admin">Admin</option>
            <option value="viewer">Viewer</option>
          </select>
          <Button type="submit" className="shrink-0" loading={loading}>
            <UserPlus className="h-4 w-4" /> Invite
          </Button>
        </form>
      )}

      <ul className="space-y-1">
        {members.map((m) => (
          <li key={m.id} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-surface-2">
            <Avatar name={m.name} id={m.id} src={m.avatar_url} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{m.name}</p>
              <p className="truncate text-xs text-faint">{m.email}</p>
            </div>
            {canManage && m.id !== ownerId ? (
              <select
                value={m.role}
                onChange={(e) => changeRole(m.id, e.target.value as InviteRole)}
                className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium capitalize text-muted outline-none"
              >
                <option value="editor">Editor</option>
                <option value="admin">Admin</option>
                <option value="viewer">Viewer</option>
              </select>
            ) : (
              <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium capitalize text-muted">
                {m.role}
              </span>
            )}
            {canManage && m.id !== ownerId && (
              <button
                onClick={() => remove(m.id)}
                className="rounded-full p-1.5 text-faint transition-colors hover:bg-elevated hover:text-priority-urgent"
                title="Remove member"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
    </Modal>
  );
};

export default MembersModal;
