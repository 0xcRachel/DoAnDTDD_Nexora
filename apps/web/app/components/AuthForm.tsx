import { Link, useSearchParams } from "@remix-run/react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "./Button";
import { Field, Input } from "./Field";
import { PasswordInput } from "./PasswordInput";
import { useSession } from "./Providers";
import { api } from "~/lib/api.client";
import { fieldError, messageOf } from "~/lib/api.error";
import { safeRedirect } from "~/lib/redirect";
import type { Me } from "~/lib/types";

const titles = {
  login: "Đăng nhập",
  register: "Tạo tài khoản",
  "forgot-password": "Quên mật khẩu",
  "reset-password": "Đặt lại mật khẩu",
  "verify-email": "Xác thực email",
};

const labels: Record<string, string> = {
  email: "Email", username: "Tên người dùng", display_name: "Tên hiển thị",
  password: "Mật khẩu", password_confirmation: "Nhập lại mật khẩu",
};

export function AuthForm({ mode }: { mode: keyof typeof titles }) {
  const [params] = useSearchParams();
  const { features, user: currentUser } = useSession();
  const [error, setError] = useState<unknown>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const next = safeRedirect(params.get("redirectTo"));
  const nextQuery = new URLSearchParams({ redirectTo: next }).toString();
  const verify = mode === "verify-email";
  const reset = mode === "reset-password";
  const verified = verify && (currentUser?.email_verified || params.get("verified") === "1");
  const fields = verify ? [] : ["email",
    ...(mode === "register" ? ["username", "display_name"] : []),
    ...(mode === "forgot-password" ? [] : ["password"]),
    ...(mode === "register" || reset ? ["password_confirmation"] : []),
  ];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      if (verify) {
        const { message } = await api<{ message: string }>("/api/v1/auth/email/verification-notification", { method: "POST" });
        setNotice(message);
      } else if (mode === "login" || mode === "register") {
        const { user } = await api<{ user: Me }>("/api/v1/auth/" + mode, {
          body, headers: { Accept: "application/json" },
        });
        window.location.assign(features.require_email_verification && !user.email_verified ? "/verify-email?" + nextQuery : next);
      } else {
        const { message } = await api<{ message: string }>("/api/v1/auth/" + mode, { body });
        setNotice(message);
      }
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="mb-1.5 text-[21px] font-semibold tracking-[-0.02em] text-ink">{titles[mode]}</h1>
      <p className="mb-6 text-caption text-muted">
        {mode === "login"
          ? "Đăng nhập để tiếp tục cuộc trò chuyện."
          : mode === "register"
            ? "Chỉ mất một phút để bắt đầu."
            : mode === "forgot-password"
              ? "Nhập email, chúng tôi sẽ gửi liên kết đặt lại mật khẩu."
              : mode === "reset-password"
                ? "Chọn mật khẩu mới cho tài khoản."
                : "Xác thực email để bảo vệ tài khoản."}
      </p>
      {verified && (
        <p role="status" className="mb-5 text-caption font-medium text-success">
          Đã xác thực email.
        </p>
      )}
      {verify && !verified && (
        <p className="mb-5 text-caption leading-relaxed text-muted">
          Mở liên kết trong email để xác thực tài khoản. Đăng nhập để yêu cầu gửi lại liên kết.
        </p>
      )}
      <form method="post" onSubmit={submit} className="grid gap-4">
        {reset && <input type="hidden" name="token" value={params.get("token") ?? ""} />}
        {fields.map((name) => {
          const issue = fieldError(error, name);
          const shared = { id: name, name, required: true, invalid: Boolean(issue) };
          return <Field key={name} label={labels[name]} htmlFor={name} error={issue}
            hint={name === "username" ? "3–32 ký tự. Dùng chữ cái không dấu, số, dấu chấm hoặc dấu gạch dưới. Ví dụ: hoang.anh" : undefined}>
            {name.startsWith("password") ? <PasswordInput {...shared} minLength={mode === "login" ? undefined : 8}
              autoComplete={mode === "login" ? "current-password" : "new-password"} /> :
              <Input {...shared} type={name === "email" ? "email" : "text"}
                defaultValue={name === "email" ? params.get("email") ?? "" : undefined} autoComplete={name}
                autoCapitalize={name === "username" ? "none" : undefined}
                spellCheck={name === "username" ? false : undefined} />}
          </Field>;
        })}
        {error != null && !fields.some((name) => fieldError(error, name)) &&
          <p role="alert" className="text-caption font-medium text-danger">{messageOf(error)}</p>}
        {notice && <p role="status" className="text-caption font-medium text-success">{notice}</p>}
        {(!verify || (currentUser && !verified)) && <Button type="submit" loading={busy} disabled={!ready || (reset && !params.get("token"))}>
          {verify ? "Gửi lại email" : titles[mode]}
        </Button>}
      </form>
      <nav className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-caption font-medium text-accent">
        {mode === "login" ? <>
          <Link to={"/register?" + nextQuery} className="hover:underline">Tạo tài khoản</Link>
          <Link to="/forgot-password" className="hover:underline">Quên mật khẩu?</Link>
        </> : <Link to={"/login?" + nextQuery} className="hover:underline">Đăng nhập</Link>}
        {verify && <Link to={next} className="hover:underline">Tiếp tục</Link>}
      </nav>
    </div>
  );
}
