"use client";

import { Button } from "@/components/ui/Button";
import { adminPage } from "./admin-skeleton";

export default function AdminError({ retry }: { retry: () => void }) {
  return (
    <main className={adminPage}>
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-900">
        <p>অ্যাডমিন প্যানেলের তথ্য লোড করা যায়নি।</p>
        <Button type="button" onClick={retry} className="mt-4">আবার চেষ্টা করুন</Button>
      </div>
    </main>
  );
}
