import { useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import { UserPlus, X } from "lucide-react";
import { Modal, Button, Input, Avatar } from "@taskflow/ui";
import { useBoardDetailStore } from "../../stores/boardDetailStore";
import type { MockMember } from "../../lib/mockData";

interface MembersModalProps {
  open: boolean;
  onClose: () => void;
  boardId: string;
  members: MockMember[];
  canManage: boolean;
  ownerId?: string;
}

const MembersModal = ({ open, onClose, boardId, members, canManage, ownerId }: MembersModalProps) => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const store = useBoardDetailStore();

  const invite = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setTimeout(() => {
      store.addMember({ email: email.trim() });
      toast.success("Member added");
      setEmail("");
      setLoading(false);
    }, 300);
  };

  const remove = (userId: string) => {
    store.removeMember(userId);
    toast.success("Member removed");
  };

  return (
    <Modal open={open} onClose={onClose} title="Members" description="Invite teammates to collaborate in real time.">
      {canManage && (
        <form onSubmit={invite} className="mb-5 flex gap-2">
          <Input placeholder="teammate@company.com" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" className="shrink-0">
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
            <span className="rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-medium capitalize text-muted">{m.role}</span>
            {canManage && m.id !== ownerId && (
              <button onClick={() => remove(m.id)} className="rounded-full p-1.5 text-faint transition-colors hover:bg-elevated hover:text-priority-urgent">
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
