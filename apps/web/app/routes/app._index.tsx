import { Link, useNavigate } from "@remix-run/react";
import { useEffect } from "react";
import { Button } from "~/components/Button";
import { EmptyState } from "~/components/EmptyState";
import { useConversations } from "~/lib/hooks";

export default function AppIndex() {
  const navigate = useNavigate();
  const { data } = useConversations();
  const first = data?.find((conversation) => !conversation.archived_at)?.id;
  useEffect(() => {
    if (first && window.matchMedia("(min-width: 768px)").matches) {
      void navigate("/app/chat/" + first, { replace: true });
    }
  }, [first, navigate]);
  return <EmptyState className="flex-1" title="Hộp thư của bạn"
    description="Chọn một cuộc trò chuyện hoặc tìm bạn bè để nhắn tin."
    action={<Button asChild><Link to="/app/contacts">Mở danh bạ</Link></Button>} />;
}
