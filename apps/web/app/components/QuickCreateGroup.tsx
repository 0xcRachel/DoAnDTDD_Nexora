import { useNavigate } from "@remix-run/react";
import { Camera, Check, Search, Users } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";

import { Avatar } from "~/components/Avatar";
import { Button } from "~/components/Button";
import { Input } from "~/components/Field";
import { Modal } from "~/components/Modal";
import { fieldError, messageOf } from "~/lib/api.error";
import { useContacts, useCreateGroup } from "~/lib/hooks";
import { cn } from "~/lib/utils";

/**
 * Fast group creation. One screen: name, optional photo, pick people. The
 * submit stays disabled until the group is actually valid, so the flow cannot
 * dead-end on a server validation error.
 */
export function QuickCreateGroup({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();
  const contacts = useContacts(open);
  const create = useCreateGroup();
  const [title, setTitle] = useState("");
  const [term, setTerm] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const friends = useMemo(() => contacts.data?.friends ?? [], [contacts.data]);

  const visible = useMemo(() => {
    const needle = term.trim().toLowerCase();
    if (!needle) return friends;
    return friends.filter(
      (friend) =>
        friend.display_name.toLowerCase().includes(needle) ||
        friend.username.toLowerCase().includes(needle),
    );
  }, [friends, term]);

  // Reset whenever the dialog closes so a reopened dialog is never stale.
  const resetMutation = useRef(create.reset);
  resetMutation.current = create.reset;

  useEffect(() => {
    if (open) return;
    setTitle("");
    setTerm("");
    setSelected([]);
    setAvatar(null);
    setPreview(null);
    resetMutation.current();
  }, [open]);

  useEffect(() => {
    if (!avatar) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(avatar);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatar]);

  const ready = title.trim().length >= 2 && selected.length > 0;
  const allChosen = visible.length > 0 && visible.every((friend) => selected.includes(friend.id));

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id],
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || create.isPending) return;
    try {
      const conversation = await create.mutateAsync({
        title: title.trim(),
        member_ids: selected,
        avatar,
      });
      onOpenChange(false);
      navigate("/app/chat/" + conversation.id);
    } catch {
      // The server message is rendered under the name field.
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Tạo nhóm mới"
      description="Đặt tên, chọn ảnh và thêm người."
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={create.isPending}>
            Hủy
          </Button>
          <Button type="submit" form="quick-create-group" loading={create.isPending} disabled={!ready}>
            Tạo nhóm
          </Button>
        </>
      }
    >
      <form id="quick-create-group" onSubmit={submit} className="space-y-5">
        <div className="flex items-start gap-3.5">
          <div className="relative mt-[22px] shrink-0">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label={preview ? "Đổi ảnh nhóm" : "Thêm ảnh nhóm"}
              className="group block rounded transition-opacity duration-140 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <Avatar name={title.trim() || "Nhóm mới"} src={preview} size="lg" square />
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-surface text-muted shadow-control">
                <Camera className="h-3 w-3" aria-hidden="true" />
              </span>
            </button>
          </div>
          <div className="min-w-0 flex-1">
            <label className="label" htmlFor="group-title">
              Tên nhóm
            </label>
            <Input
              id="group-title"
              name="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ví dụ: Nhóm đồ án CNTT"
              maxLength={120}
              autoFocus
              required
              invalid={Boolean(fieldError(create.error, "title"))}
            />
            {fieldError(create.error, "title") ? (
              <p className="error-text mt-1.5" role="alert">
                {fieldError(create.error, "title")}
              </p>
            ) : (
              <p className="mt-1.5 text-caption text-muted">Bấm vào ảnh để chọn ảnh nhóm.</p>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label="Ảnh nhóm"
              onChange={(event) => setAvatar(event.target.files?.[0] ?? null)}
            />
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <span className="label mb-0">Thành viên</span>
            <span className="text-meta text-faint">
              Đã chọn {selected.length} người
            </span>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
              aria-hidden="true"
            />
            <Input
              aria-label="Tìm bạn bè"
              placeholder="Tìm bạn bè"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              className="pl-9"
            />
          </div>

          {contacts.isPending ? (
            <div className="mt-2 space-y-px">
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex animate-pulse items-center gap-3 rounded-sm px-2 py-2.5">
                  <span className="h-9 w-9 shrink-0 rounded-full bg-elevated" />
                  <span className="h-3 w-32 rounded-xs bg-elevated" />
                </div>
              ))}
            </div>
          ) : contacts.isError ? (
            <p role="alert" className="mt-3 text-caption text-danger">
              {messageOf(contacts.error)}
            </p>
          ) : visible.length === 0 ? (
            <p className="mt-3 flex items-center gap-2 text-caption text-muted">
              <Users className="h-4 w-4 text-faint" aria-hidden="true" />
              {term.trim() ? "Không tìm thấy người phù hợp." : "Chưa có bạn bè để thêm."}
            </p>
          ) : (
            <>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-meta text-faint">
                  {selected.length === 0 ? "Chọn ít nhất một người" : "Sẵn sàng tạo nhóm"}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelected(allChosen ? [] : visible.map((friend) => friend.id))
                  }
                  className="text-caption font-medium text-accent transition-colors duration-140 hover:underline"
                >
                  {allChosen ? "Bỏ chọn" : "Chọn tất cả"}
                </button>
              </div>

              <ul className="relative mt-1 max-h-[16rem] divide-y divide-line overflow-y-auto rounded border border-line">
                {visible.map((friend) => {
                  const checked = selected.includes(friend.id);
                  return (
                    <li key={friend.id}>
                      <label
                        className={cn(
                          "flex cursor-pointer items-center gap-3 px-3 py-2.5",
                          "transition-colors duration-140 ease-editorial",
                          checked ? "bg-accent-soft" : "hover:bg-elevated",
                        )}
                      >
                        <Avatar size="sm" name={friend.display_name} src={friend.avatar_url} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13.5px] font-medium text-ink">
                            {friend.display_name}
                          </span>
                          <span className="block truncate text-meta text-faint">@{friend.username}</span>
                        </span>
                        <input
                          type="checkbox"
                          name="member"
                          value={friend.id}
                          checked={checked}
                          onChange={() => toggle(friend.id)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={cn(
                            "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-xs border",
                            checked ? "border-ink bg-ink text-canvas" : "border-line-strong bg-surface",
                          )}
                        >
                          {checked ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        {create.error && !fieldError(create.error, "title") ? (
          <p role="alert" className="text-caption font-medium text-danger">
            {messageOf(create.error)}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
