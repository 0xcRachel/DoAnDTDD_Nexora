import { cn } from "~/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-sm bg-line/60", className)} aria-hidden="true" />;
}

export function SkeletonRows({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("space-y-1 px-2 py-2", className)} aria-busy="true" aria-live="polite">
      <span className="sr-only">Đang tải nội dung</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 rounded px-2 py-2.5">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className={cn("h-3", index % 3 === 0 ? "w-1/2" : "w-2/5")} />
            <Skeleton className={cn("h-2.5", index % 2 === 0 ? "w-3/4" : "w-3/5")} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonMessages({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-6 px-4 py-6" aria-busy="true" aria-live="polite">
      <span className="sr-only">Đang tải tin nhắn</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className={cn("flex max-w-[72%] flex-col gap-2", index % 2 === 1 && "ml-auto items-end")}>
          <Skeleton className="h-2.5 w-16" />
          <Skeleton className={cn("h-11 rounded-lg", index % 3 === 0 ? "w-52" : "w-72")} />
        </div>
      ))}
    </div>
  );
}
