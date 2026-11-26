import type { PassbookExportAction } from "./passbook-export";

export function exportPassbook(html: string, _action: PassbookExportAction, title = "পাসবই প্রিন্ট"): Promise<void> {
  return new Promise((resolve, reject) => {
    const frame = document.createElement("iframe");
    frame.title = title;
    frame.setAttribute("aria-hidden", "true");
    frame.tabIndex = -1;
    Object.assign(frame.style, {
      position: "fixed",
      width: "1px",
      height: "1px",
      opacity: "0",
      pointerEvents: "none",
    });

    const timeout = window.setTimeout(() => {
      frame.remove();
      reject(new Error("প্রিন্টের জন্য নথি প্রস্তুত করা যায়নি।"));
    }, 10_000);

    frame.onload = () => {
      window.clearTimeout(timeout);
      const printWindow = frame.contentWindow;
      try {
        if (!printWindow) throw new Error("প্রিন্টের জন্য নথি প্রস্তুত করা যায়নি।");
        printWindow.focus();
        printWindow.print();
        resolve();
      } catch (error) {
        reject(error);
      } finally {
        frame.remove();
      }
    };

    frame.srcdoc = html;
    document.body.appendChild(frame);
  });
}
