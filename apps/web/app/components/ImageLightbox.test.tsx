import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useRef, useState } from "react";
import { describe, expect, it } from "vitest";

import { ImageLightbox } from "~/components/ImageLightbox";
import type { Attachment } from "~/lib/types";

function attachment(id: string, name: string): Attachment {
  return {
    id,
    original_name: name,
    mime: "image/png",
    size_bytes: 1024,
    width: 736,
    height: 736,
    is_image: true,
    scan_status: "clean",
    url: `/api/v1/attachments/${id}`,
    preview_url: null,
    created_at: null,
  };
}

/**
 * The viewer is a controlled Radix dialog with no `Dialog.Trigger`, so Radix has
 * no element of its own to return focus to. Without the `returnFocusTo` hand-off
 * Escape dropped focus on `<body>` and a keyboard user lost their place in the
 * thread.
 */
function Viewer({ images }: { images: Attachment[] }) {
  const [index, setIndex] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);

  return (
    <div>
      <button ref={opener} type="button" onClick={() => setIndex(0)}>
        Mở ảnh
      </button>
      <ImageLightbox
        images={images}
        index={index}
        onIndexChange={setIndex}
        onClose={() => setIndex(null)}
        returnFocusTo={opener}
      />
    </div>
  );
}

describe("ImageLightbox", () => {
  it("hands focus back to the thumbnail that opened it", async () => {
    render(<Viewer images={[attachment("01A", "anh-mot.png")]} />);

    const opener = screen.getByRole("button", { name: "Mở ảnh" });
    opener.focus();
    fireEvent.click(opener);

    await screen.findByRole("dialog");
    expect(document.activeElement).not.toBe(opener);

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(opener));
  });

  it("closes on Escape even without a thumbnail to return to", async () => {
    function Detached() {
      const [index, setIndex] = useState<number | null>(0);
      return (
        <ImageLightbox
          images={[attachment("01B", "khong-nguon.png")]}
          index={index}
          onIndexChange={setIndex}
          onClose={() => setIndex(null)}
        />
      );
    }

    render(<Detached />);
    await screen.findByRole("dialog");

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("steps through the gallery with the arrow keys", async () => {
    render(<Viewer images={[attachment("01A", "anh-mot.png"), attachment("01B", "anh-hai.png")]} />);

    fireEvent.click(screen.getByRole("button", { name: "Mở ảnh" }));
    const dialog = await screen.findByRole("dialog");
    expect(screen.getByText("1 / 2")).toBeTruthy();

    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    await waitFor(() => expect(screen.getByText("2 / 2")).toBeTruthy());
    expect(screen.getByRole("heading", { name: "anh-hai.png" })).toBeTruthy();

    fireEvent.keyDown(dialog, { key: "ArrowLeft" });
    await waitFor(() => expect(screen.getByText("1 / 2")).toBeTruthy());
  });

  it("renders the download and new-tab links for the current image", async () => {
    render(<Viewer images={[attachment("01C", "anh-ba.png")]} />);

    fireEvent.click(screen.getByRole("button", { name: "Mở ảnh" }));
    const dialog = await screen.findByRole("dialog");

    const download = dialog.querySelector("a[download]");
    expect(download?.getAttribute("href")).toBe("/api/v1/attachments/01C");
    expect(download?.getAttribute("download")).toBe("anh-ba.png");

    const openInTab = dialog.querySelector('a[target="_blank"]');
    expect(openInTab?.getAttribute("href")).toBe("/api/v1/attachments/01C");
  });
});
