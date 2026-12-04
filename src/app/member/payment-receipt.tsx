"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { Download, Printer, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { closeMemberDialog } from "./member-dialog";

export interface PaymentReceiptData {
  approved: boolean;
  amount: string;
  status: React.ReactNode;
  fields: { label: string; value: string }[];
  note?: string;
  filename: string;
  title?: string;
  amountLabel?: string;
}

export function PaymentReceipt({
  receipt,
  onClose,
  dialogRef,
}: {
  receipt: PaymentReceiptData | null;
  onClose: () => void;
  dialogRef: React.RefObject<HTMLDialogElement | null>;
}) {
  const documentRef = useRef<HTMLElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [exportError, setExportError] = useState(false);

  useEffect(() => {
    if (!receipt) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, [dialogRef, receipt]);

  async function download() {
    const element = documentRef.current;
    if (!receipt || !element || downloading) return;
    setExportError(false);
    setDownloading(true);
    try {
      const [{ toCanvas }, { PDFDocument, PageSizes }] = await Promise.all([
        import("html-to-image"),
        import("pdf-lib"),
      ]);
      await document.fonts.ready;
      const canvas = await toCanvas(element, { backgroundColor: "#FFFFFF", pixelRatio: 3 });
      const pdf = await PDFDocument.create();
      const image = await pdf.embedPng(canvas.toDataURL("image/png"));
      const page = pdf.addPage(PageSizes.A4);
      const margin = 30;
      const fitted = image.scaleToFit(page.getWidth() - 2 * margin, page.getHeight() - 2 * margin);
      page.drawImage(image, { ...fitted, x: (page.getWidth() - fitted.width) / 2, y: page.getHeight() - margin - fitted.height });
      const blob = new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = receipt.filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setExportError(true);
    } finally {
      setDownloading(false);
    }
  }

  if (!receipt) return null;

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby="payment-receipt-dialog-heading"
      onClose={() => { setExportError(false); onClose(); }}
      onCancel={(event) => {
        event.preventDefault();
        if (!downloading) closeMemberDialog(event.currentTarget);
      }}
      onClick={(event) => {
        if (!downloading && event.target === event.currentTarget) closeMemberDialog(event.currentTarget);
      }}
      className="member-dialog payment-receipt-dialog fixed inset-0 mx-auto mb-0 mt-auto max-h-[94dvh] w-full max-w-none overflow-auto overscroll-contain rounded-t-xl border border-slate-200 bg-acs-paper p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/45 sm:m-auto sm:max-w-2xl sm:rounded-xl"
    >
      <style>{`
        @media print {
          body:has(> .payment-receipt-dialog[open]) > :not(.payment-receipt-dialog) { display: none !important; }
          body:has(.payment-receipt-dialog[open]) { height: auto; overflow: visible; background: white; }
          .payment-receipt-dialog[open] {
            position: absolute; inset: 0; max-height: none; max-width: none;
            margin: 0; padding: 0; border: 0; border-radius: 0; box-shadow: none;
            background: white; overflow: visible;
          }
          .payment-receipt-dialog[open]::backdrop { display: none; }
        }
      `}</style>
      <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6 print:p-0">
        <header className="mb-3 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <h2 id="payment-receipt-dialog-heading" className="text-xl text-acs-emerald-950">লেনদেনের বিবরণ</h2>
          <button
            type="button"
            aria-label="রসিদ বন্ধ করুন"
            disabled={downloading}
            onClick={() => closeMemberDialog(dialogRef.current)}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-acs-emerald-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>
        <div className="mb-3 grid grid-cols-1 gap-2 min-[370px]:grid-cols-2 print:hidden">
          <Button type="button" variant="outline" className="min-h-11 gap-2" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            প্রিন্ট করুন
          </Button>
          <Button type="button" variant="primary" className="min-h-11 gap-2" disabled={downloading} onClick={() => void download()}>
            <Download className="h-4 w-4" aria-hidden="true" />
            {downloading ? "PDF তৈরি হচ্ছে..." : "PDF ডাউনলোড"}
          </Button>
        </div>
        {exportError && (
          <p role="alert" className="mb-3 text-sm text-red-800 print:hidden">PDF ডাউনলোড করা যায়নি। আবার চেষ্টা করুন।</p>
        )}
        <article ref={documentRef} className="payment-receipt-document rounded-xl border border-slate-200 bg-white p-4 sm:p-6 print:rounded-none print:border-0">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
            <Image src="/brand/payment-receipt-emblem.png" alt="" width={52} height={56}
              unoptimized loading="eager" className="h-14 w-[52px] shrink-0 object-contain" />
            <div>
              <p className="text-sm font-semibold text-acs-emerald-950">আল-ইফাদা কো-অপারেটিভ সেভিংস</p>
              <h3 className="mt-0.5 text-xl text-acs-emerald-950 sm:text-2xl">
                {receipt.title ?? (receipt.approved ? "কিস্তির রসিদ" : "কিস্তির বিবরণ")}
              </h3>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 py-4">
            <div>
              <p className="text-sm text-slate-600">{receipt.amountLabel ?? (receipt.approved ? "জমার পরিমাণ" : "পাঠানো টাকার পরিমাণ")}</p>
              <p className="text-3xl font-semibold tabular-nums text-acs-emerald-950">{receipt.amount}</p>
            </div>
            {receipt.status}
          </div>
          <dl className="divide-y divide-slate-100">
            {receipt.fields.map(({ label, value }) => (
              <div key={label} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-2 py-2.5">
                <dt className="text-sm text-slate-600">{label}</dt>
                <dd className="break-words text-right font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          {receipt.note && <p className="border-t border-slate-200 pt-3 text-sm text-slate-700">{receipt.note}</p>}
        </article>
      </div>
    </dialog>,
    document.body,
  );
}
