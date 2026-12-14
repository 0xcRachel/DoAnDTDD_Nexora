import { Outlet } from "@remix-run/react";
import { PageHeader, PageShell } from "~/components/PageHeader";

export default function SettingsLayout() {
  return (
    <div>
      <PageHeader
        title="Cài đặt"
        description="Tài khoản, quyền riêng tư và cách NEXORA hiển thị."
        backTo="/app"
        width="wide"
      />
      <PageShell width="wide">
        <Outlet />
      </PageShell>
    </div>
  );
}
