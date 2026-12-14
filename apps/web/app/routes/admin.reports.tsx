import type { LoaderFunctionArgs } from "@remix-run/node";
import { Link } from "@remix-run/react";
import { useState } from "react";
import { Button } from "~/components/Button";
import { EmptyState, ErrorState } from "~/components/EmptyState";
import { PageHeader } from "~/components/PageHeader";
import { messageOf } from "~/lib/api.error";
import { requireModerator } from "~/lib/api.server";
import { useAdminReports, useResolveReport } from "~/lib/hooks";
import type { ReportRow } from "~/lib/types";

export async function loader({ request }: LoaderFunctionArgs) {
  await requireModerator(request);
  return null;
}

const states = { open: "Đang chờ", resolved: "Đã xử lý", dismissed: "Đã bỏ qua" };

export default function Reports() {
  const [status, setStatus] = useState<ReportRow["status"]>("open");
  const reports = useAdminReports(status);
  const resolve = useResolveReport();
  return <main className="mx-auto max-w-4xl px-5 py-6">
    <PageHeader title="Báo cáo kiểm duyệt" backTo="/app" />
    <div className="flex flex-wrap gap-2">
      {(Object.keys(states) as ReportRow["status"][]).map((key) => <Button key={key}
        aria-pressed={key === status} variant={key === status ? "primary" : "secondary"}
        onClick={() => setStatus(key)}>{states[key]}</Button>)}
    </div>
    {reports.isError && <ErrorState description={messageOf(reports.error)} onRetry={() => void reports.refetch()} />}
    {resolve.isError && <p role="alert" className="text-danger">{messageOf(resolve.error)}</p>}
    {reports.isPending && <p className="mt-4 text-muted">Đang tải…</p>}
    {reports.data?.data.length === 0 && <EmptyState title="Không có báo cáo" />}
    <ul className="mt-4">{reports.data?.data.map((item) => <li key={item.id} className="grid gap-2 border-b border-line py-4">
      <h2 className="font-semibold">{item.reason}</h2>
      <p className="text-sm text-muted">{item.reporter?.display_name} {item.target && "→ " + item.target.display_name}</p>
      {item.details && <p>{item.details}</p>}
      {item.message && <blockquote className="border-l-2 border-line pl-3">{item.message.body}
        <Link className="ml-2 text-accent" to={"/app/chat/" + item.message.conversation_id + "?message=" + item.message.id}>Mở hội thoại</Link>
      </blockquote>}
      {status === "open" && <div className="flex gap-2">
        <Button size="sm" disabled={resolve.isPending} onClick={() => resolve.mutate({ id: item.id, status: "resolved" })}>Đã xử lý</Button>
        <Button size="sm" variant="secondary" disabled={resolve.isPending}
          onClick={() => resolve.mutate({ id: item.id, status: "dismissed" })}>Bỏ qua</Button>
      </div>}
    </li>)}</ul>
  </main>;
}
