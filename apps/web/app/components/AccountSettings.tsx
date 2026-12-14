import { NavLink } from "@remix-run/react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Avatar } from "./Avatar";
import { Button } from "./Button";
import { Field, FilePicker, Input, Section, Select, Switch, Textarea } from "./Field";
import { PasswordInput } from "./PasswordInput";
import { useSession } from "./Providers";
import { ThemeSegmented } from "./ThemeControl";
import { fieldError, messageOf } from "~/lib/api.error";
import { useChangePassword, useUpdateProfile, useUpdateSettings } from "~/lib/hooks";
import { useThemeStore } from "~/lib/theme";
import { toast } from "~/lib/toast";
import { cn } from "~/lib/utils";
import type { Me, PresenceVisibility, UserSettings } from "~/lib/types";

type Mode = "profile" | "privacy" | "security" | "appearance" | "notifications";

export function AccountSettings({ mode }: { mode: Mode }) {
  const session = useSession();
  if (!session.user) return null;
  return <SettingsForm key={mode + session.user.id} mode={mode} user={session.user} setUser={session.setUser} />;
}

/** A quiet inline status that replaces a toast for settings that save themselves. */
function SaveStatus({ state }: { state: "idle" | "saving" | "saved" }) {
  return (
    <p
      role="status"
      aria-live="polite"
      className={cn(
        "text-meta transition-opacity duration-180 ease-editorial",
        state === "idle" ? "opacity-0" : "opacity-100",
        state === "saved" ? "text-muted" : "text-faint",
      )}
    >
      {state === "saving" ? "Đang lưu…" : state === "saved" ? "Đã lưu" : "Đã lưu"}
    </p>
  );
}

function SettingsForm({ mode, user, setUser }: { mode: Mode; user: Me; setUser: (user: Me) => void }) {
  const profile = useUpdateProfile();
  const password = useChangePassword();
  const settings = useUpdateSettings();
  const { motion, setMotion, setTheme } = useThemeStore();
  const preferences = user.settings.notification_preferences;
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const savedTimer = useRef<number | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  useEffect(() => {
    setTheme(user.settings.theme);
  }, [setTheme, user.settings.theme]);

  useEffect(() => {
    return () => {
      if (savedTimer.current) window.clearTimeout(savedTimer.current);
    };
  }, []);

  function flashSaved() {
    setSaveState("saved");
    if (savedTimer.current) window.clearTimeout(savedTimer.current);
    savedTimer.current = window.setTimeout(() => setSaveState("idle"), 2200);
  }

  function update(patch: Partial<UserSettings>) {
    setSaveState("saving");
    settings.mutate(patch, {
      onSuccess: ({ settings: updated }) => {
        setUser({ ...user, settings: updated });
        flashSaved();
      },
      onError: (error) => {
        setSaveState("idle");
        toast.error(messageOf(error));
      },
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const get = (name: string) => String(form.get(name) ?? "");

    if (mode === "profile") {
      const avatar = form.get("avatar");
      profile.mutate(
        {
          display_name: get("display_name"),
          username: get("username"),
          bio: get("bio"),
          status: get("status") as "active" | "away" | "busy",
          avatar: avatar instanceof File && avatar.size ? avatar : null,
        },
        {
          onSuccess: ({ user: updated }) => {
            setUser({ ...user, ...updated });
            const avatarInput = element.elements.namedItem("avatar");
            if (avatarInput instanceof HTMLInputElement) avatarInput.value = "";
            setAvatarPreview(null);
            toast.success("Đã cập nhật hồ sơ.");
          },
        },
      );
    } else if (mode === "security") {
      password.mutate(
        {
          current_password: get("current_password"),
          password: get("password"),
          password_confirmation: get("password_confirmation"),
        },
        {
          onSuccess: ({ message }) => {
            element.reset();
            toast.success(message);
          },
        },
      );
    }
  }

  const error = profile.error ?? password.error ?? settings.error;
  const pending = profile.isPending || password.isPending;
  const heading = headings[mode];

  return (
    <div className="grid gap-6 md:grid-cols-[15rem_minmax(0,1fr)] md:gap-10">
      <SettingsNav mode={mode} />

      <div className="min-w-0 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-ink">{heading.title}</h2>
            <p className="mt-1 text-caption text-muted">{heading.description}</p>
          </div>
          {(mode === "privacy" || mode === "appearance" || mode === "notifications") && (
            <SaveStatus state={saveState} />
          )}
        </div>

        {(mode === "profile" || mode === "security") && (
          <form ref={formRef} method="post" onSubmit={submit} className="space-y-6">
            {mode === "profile" ? (
              <>
                <Section title="Ảnh đại diện" description="Ảnh vuông, hiển thị cạnh tên bạn.">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                    <Avatar
                      name={user.display_name}
                      src={avatarPreview ?? user.avatar_url}
                      size="lg"
                      className="mt-0.5"
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <FilePicker
                        id="avatar"
                        name="avatar"
                        accept="image/*"
                        shape="image"
                        label="Chọn ảnh"
                        hint="PNG hoặc JPG, tối đa 5 MB"
                        onChange={(file) => {
                          setAvatarPreview(file ? URL.createObjectURL(file) : null);
                        }}
                      />
                      <p className="text-meta text-faint">Ảnh mới chỉ được lưu khi bạn bấm Lưu thay đổi.</p>
                    </div>
                  </div>
                </Section>

                <Section title="Thông tin cá nhân" description="Tên và tiểu sử người khác nhìn thấy.">
                  <div className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Tên hiển thị" htmlFor="display_name" error={fieldError(error, "display_name")}>
                        <Input id="display_name" name="display_name" defaultValue={user.display_name} required />
                      </Field>
                      <Field
                        label="Tên người dùng"
                        htmlFor="username"
                        error={fieldError(error, "username")}
                        hint="Dùng để người khác tìm bạn."
                      >
                        <Input id="username" name="username" defaultValue={user.username} required />
                      </Field>
                    </div>
                    <Field label="Tiểu sử" htmlFor="bio" error={fieldError(error, "bio")}>
                      <Textarea
                        id="bio"
                        name="bio"
                        defaultValue={user.bio ?? ""}
                        maxLength={500}
                        placeholder="Một dòng về bạn"
                      />
                    </Field>
                    <Field label="Trạng thái" htmlFor="status" error={fieldError(error, "status")}>
                      <Select id="status" name="status" defaultValue={user.status}>
                        <option value="active">Đang hoạt động</option>
                        <option value="away">Vắng mặt</option>
                        <option value="busy">Bận</option>
                      </Select>
                    </Field>
                  </div>
                </Section>
              </>
            ) : (
              <Section title="Đổi mật khẩu" description="Dùng mật khẩu mạnh, ít nhất 8 ký tự.">
                <div className="max-w-md space-y-4">
                  <Field label="Mật khẩu hiện tại" htmlFor="current_password" error={fieldError(error, "current_password")}>
                    <PasswordInput
                      id="current_password"
                      name="current_password"
                      required
                      autoComplete="current-password"
                    />
                  </Field>
                  <Field
                    label="Mật khẩu mới"
                    htmlFor="password"
                    error={fieldError(error, "password")}
                    hint="Ít nhất 8 ký tự."
                  >
                    <PasswordInput id="password" name="password" required minLength={8} autoComplete="new-password" />
                  </Field>
                  <Field
                    label="Nhập lại mật khẩu mới"
                    htmlFor="password_confirmation"
                    error={fieldError(error, "password_confirmation")}
                  >
                    <PasswordInput
                      id="password_confirmation"
                      name="password_confirmation"
                      required
                      minLength={8}
                      autoComplete="new-password"
                    />
                  </Field>
                </div>
              </Section>
            )}

            {error ? (
              <p role="alert" className="text-caption font-medium text-danger">
                {messageOf(error)}
              </p>
            ) : null}

            <div className="flex items-center gap-2">
              <Button type="submit" loading={pending}>
                {mode === "profile" ? "Lưu thay đổi" : "Đổi mật khẩu"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={() => {
                  formRef.current?.reset();
                  setAvatarPreview(null);
                }}
              >
                Hoàn tác
              </Button>
            </div>
          </form>
        )}

        {mode === "privacy" && (
          <Section title="Ai thấy bạn" description="Trạng thái hoạt động và biên nhận đã đọc.">
            <div className="divide-y divide-line">
              <div className="flex items-center justify-between gap-6 py-3.5">
                <div className="min-w-0">
                  <p className="text-[13.5px] font-medium text-ink">Trạng thái hoạt động</p>
                  <p className="mt-0.5 text-caption text-muted">Ai có thể thấy bạn đang trực tuyến.</p>
                </div>
                <Select
                  aria-label="Ai có thể thấy bạn đang hoạt động"
                  className="w-[11.5rem] shrink-0"
                  value={user.settings.presence_visibility}
                  disabled={settings.isPending}
                  onChange={(event) =>
                    update({ presence_visibility: event.target.value as PresenceVisibility })
                  }
                >
                  <option value="everyone">Mọi người</option>
                  <option value="friends">Bạn bè</option>
                  <option value="nobody">Không ai</option>
                </Select>
              </div>
              <Switch
                label="Gửi trạng thái đã đọc"
                description="Người gửi biết bạn đã xem tin nhắn."
                checked={user.settings.read_receipts}
                disabled={settings.isPending}
                onChange={(read_receipts) => update({ read_receipts })}
              />
            </div>
          </Section>
        )}

        {mode === "appearance" && (
          <Section title="Màu và chuyển động" description="Chủ đề, và cách giao diện chuyển trạng thái.">
            <div className="divide-y divide-line">
              <div className="py-3.5">
                <p className="text-[13.5px] font-medium text-ink">Chủ đề</p>
                <p className="mb-3 mt-0.5 text-caption text-muted">Theo hệ thống sẽ đổi cùng Windows.</p>
                <ThemeSegmented className="max-w-sm" onChange={(theme) => update({ theme })} />
              </div>
              <Switch
                label="Hiệu ứng chuyển động"
                description="Tắt để giao diện chuyển trạng thái tức thì."
                checked={motion}
                onChange={setMotion}
              />
            </div>
          </Section>
        )}

        {mode === "notifications" && (
          <Section title="Kênh nhận thông báo" description="Chọn cách NEXORA nhắc bạn.">
            <div className="divide-y divide-line">
              {(
                [
                  ["desktop", "Thông báo trên máy tính", "Hiện thông báo khi bạn không mở NEXORA."],
                  ["sound", "Âm thanh", "Phát một tiếng ngắn khi có tin mới."],
                  ["mentions_only", "Chỉ khi được nhắc đến", "Bỏ qua các tin nhắn không gọi tên bạn."],
                ] as const
              ).map(([key, label, description]) => (
                <Switch
                  key={key}
                  label={label}
                  description={description}
                  checked={preferences[key]}
                  disabled={settings.isPending}
                  onChange={(enabled) =>
                    update({ notification_preferences: { ...preferences, [key]: enabled } })
                  }
                />
              ))}
            </div>
          </Section>
        )}

        {mode !== "profile" && mode !== "security" && error ? (
          <p role="alert" className="text-caption font-medium text-danger">
            {messageOf(error)}
          </p>
        ) : null}
      </div>
    </div>
  );
}

const headings: Record<Mode, { title: string; description: string }> = {
  profile: { title: "Hồ sơ", description: "Tên, ảnh và trạng thái người khác nhìn thấy." },
  privacy: { title: "Quyền riêng tư", description: "Kiểm soát ai thấy bạn đang hoạt động." },
  security: { title: "Bảo mật", description: "Mật khẩu dùng để đăng nhập tài khoản." },
  appearance: { title: "Giao diện", description: "Chủ đề sáng, tối và hiệu ứng chuyển động." },
  notifications: { title: "Thông báo", description: "Khi nào NEXORA được phép làm phiền bạn." },
};

const navigation: { to: string; label: string; mode: Mode }[] = [
  { to: "profile", label: "Hồ sơ", mode: "profile" },
  { to: "privacy", label: "Quyền riêng tư", mode: "privacy" },
  { to: "security", label: "Bảo mật", mode: "security" },
  { to: "appearance", label: "Giao diện", mode: "appearance" },
  { to: "notifications", label: "Thông báo", mode: "notifications" },
];

/** Section nav: a quiet vertical list on desktop, a scrollable row on phones. */
export function SettingsNav({ mode }: { mode: Mode }) {
  return (
    <nav aria-label="Mục cài đặt" className="-mx-6 overflow-x-auto px-6 md:mx-0 md:overflow-visible md:px-0">
      <ul className="flex gap-1 md:sticky md:top-24 md:flex-col md:gap-0.5">
        {navigation.map((item) => {
          const active = item.mode === mode;
          return (
            <li key={item.to} className="shrink-0">
              <NavLink
                to={"/app/settings/" + item.to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center whitespace-nowrap rounded px-3 text-[13px] font-medium md:h-9 md:w-full",
                  "transition-colors duration-140 ease-editorial",
                  active
                    ? "bg-elevated text-ink shadow-control"
                    : "text-muted hover:bg-elevated/70 hover:text-ink",
                )}
              >
                {item.label}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
