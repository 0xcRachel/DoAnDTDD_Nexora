import { Link } from "@remix-run/react";
import { gsap } from "gsap";
import { Bookmark, MessageCircle, Users } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "~/components/Button";

export default function Landing() {
  const page = useRef<HTMLElement>(null);
  useEffect(() => {
    if (
      !page.current ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.motion === "off" ||
      !("IntersectionObserver" in window)
    )
      return;
    const animations: gsap.core.Tween[] = [];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          animations.push(
            gsap.from(entry.target.querySelectorAll("[data-reveal]"), {
              y: 14,
              opacity: 0,
              duration: 0.45,
              stagger: 0.05,
              ease: "power2.out",
              clearProps: "all",
            }),
          );
        }
      },
      { threshold: 0.14 },
    );
    page.current.querySelectorAll("section").forEach((section) => observer.observe(section));
    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.revert());
    };
  }, []);

  return (
    <main ref={page} className="mx-auto w-full max-w-6xl px-6 lg:px-10">
      <header className="flex items-center justify-between border-b border-line py-5">
        <Link to="/" className="flex items-baseline gap-2">
          <span className="font-display text-[17px] font-semibold tracking-[0.02em] text-ink">NEXORA</span>
          <span className="hidden text-meta text-faint sm:inline">Nhắn tin cho nhóm nhỏ</span>
        </Link>
        <Button variant="secondary" size="sm" asChild>
          <Link to="/login">Đăng nhập</Link>
        </Button>
      </header>

      <section className="grid items-center gap-12 border-b border-line py-16 md:grid-cols-[1.15fr_1fr] md:py-24">
        <div>
          <h1
            data-reveal
            className="max-w-[16ch] font-display text-[40px] font-semibold leading-[1.06] tracking-[-0.03em] text-ink sm:text-[52px] lg:text-[58px]"
          >
            Cuộc trò chuyện đáng để giữ lại.
          </h1>
          <p data-reveal className="mt-6 max-w-[46ch] text-[16px] leading-relaxed text-muted">
            Nhắn tin tức thời với bạn bè, cùng lên kế hoạch trong nhóm và tìm lại những tin nhắn quan
            trọng.
          </p>
          <div data-reveal className="mt-9 flex flex-wrap items-center gap-3">
            <Button size="lg" asChild>
              <Link to="/register">Tạo tài khoản</Link>
            </Button>
            <Button size="lg" variant="ghost" asChild>
              <Link to="/login">Tôi đã có tài khoản</Link>
            </Button>
          </div>
        </div>

        <div
          data-reveal
          aria-hidden="true"
          className="rounded-xl border border-line bg-surface p-1.5 shadow-float"
        >
          <div className="flex items-center gap-2.5 border-b border-line px-3 pb-3 pt-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-brand-plate text-[11px] font-semibold text-brand-mark">
              NC
            </span>
            <div>
              <p className="text-[13px] font-medium leading-tight text-ink">Nhóm cuối tuần</p>
              <p className="mt-0.5 text-[11px] leading-none text-faint">4 thành viên</p>
            </div>
          </div>
          <div className="space-y-2 px-3 py-4">
            <p className="max-w-[85%] rounded-lg rounded-bl-xs border border-line bg-canvas px-3 py-2 text-[13px] leading-snug text-ink">
              Chiều thứ bảy mình gặp nhau nhé?
            </p>
            <p className="ml-auto max-w-[85%] rounded-lg rounded-br-xs bg-bubble px-3 py-2 text-[13px] leading-snug text-bubble-ink">
              Được chứ. Mình gửi địa điểm vào nhóm.
            </p>
            <p className="max-w-[85%] rounded-lg rounded-bl-xs border border-line bg-canvas px-3 py-2 text-[13px] leading-snug text-ink">
              Hay quá, mình lưu lại rồi.
            </p>
          </div>
          <div className="mx-3 mb-2 rounded border border-line bg-canvas px-3 py-2 text-[13px] text-faint">
            Viết tin nhắn…
          </div>
        </div>
      </section>

      <section className="grid gap-8 py-14 sm:grid-cols-3 md:py-16">
        {[
          { icon: MessageCircle, title: "Nhắn tin tức thời", copy: "Gửi tin, ảnh và tệp ngay trong cuộc trò chuyện." },
          { icon: Users, title: "Trò chuyện nhóm", copy: "Tạo nhóm riêng cho bạn bè, lớp học hoặc đồng nghiệp." },
          { icon: Bookmark, title: "Lưu tin quan trọng", copy: "Mở lại tin đã lưu và đi thẳng đến cuộc trò chuyện." },
        ].map(({ icon: Icon, title, copy }) => (
          <article key={title} data-reveal className="border-t border-line pt-5">
            <Icon className="h-[18px] w-[18px] text-muted" aria-hidden />
            <h2 className="mt-3 font-display text-[15px] font-semibold text-ink">{title}</h2>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{copy}</p>
          </article>
        ))}
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-6 text-meta text-faint">
        <p>NEXORA</p>
        <nav className="flex items-center gap-4">
          <Link to="/login" className="transition-colors duration-140 hover:text-ink">
            Đăng nhập
          </Link>
          <Link to="/register" className="transition-colors duration-140 hover:text-ink">
            Tạo tài khoản
          </Link>
        </nav>
      </footer>
    </main>
  );
}
