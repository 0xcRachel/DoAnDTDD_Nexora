import { Link, Outlet } from "@remix-run/react";

export default function AuthLayout() {
  return (
    <main className="flex min-h-dvh flex-col bg-canvas">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
        <Link
          to="/"
          className="font-display text-[17px] font-semibold tracking-[0.02em] text-ink transition-opacity duration-140 hover:opacity-70"
        >
          NEXORA
        </Link>
        <Link
          to="/"
          className="text-meta text-muted transition-colors duration-140 hover:text-ink"
        >
          Về trang chủ
        </Link>
      </header>

      <div className="flex flex-1 items-center justify-center px-5 pb-16">
        <div className="w-full max-w-[26rem]">
          <div className="card p-6 sm:p-8">
            <Outlet />
          </div>
          <p className="mt-5 text-center text-meta text-faint">
            Nhắn tin cho bạn bè và nhóm nhỏ.
          </p>
        </div>
      </div>
    </main>
  );
}
