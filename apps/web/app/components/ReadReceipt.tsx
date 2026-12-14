import { Check, CheckCheck } from "lucide-react";

/**
 * Per-user read indicator. It is only rendered when the API actually reported a
 * receipt for that user, never inferred from "the other person is online".
 *
 * The label lives in `aria-label` rather than a `sr-only` span: a clipped
 * off-screen node inside the message scroller has no positioned ancestor and
 * would place itself against the initial containing block, silently adding
 * hundreds of pixels of scrollable height to the page.
 */
export function ReadReceipt({ read }: { read: boolean }) {
  if (read) {
    return (
      <span
        role="img"
        aria-label="Đã xem"
        title="Đã xem"
        className="inline-flex items-center gap-0.5 text-[10.5px] text-accent"
      >
        <CheckCheck className="h-3 w-3" aria-hidden="true" />
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label="Đã gửi"
      title="Đã gửi"
      className="inline-flex items-center gap-0.5 text-[10.5px] text-muted"
    >
      <Check className="h-3 w-3" aria-hidden="true" />
    </span>
  );
}
