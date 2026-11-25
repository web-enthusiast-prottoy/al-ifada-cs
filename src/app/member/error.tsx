"use client";

import { Button } from "@/components/ui/Button";

export default function MemberError({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <div role="alert" className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-900">
        <p>সদস্য হিসাবের তথ্য লোড করা যায়নি।</p>
        <Button type="button" onClick={retry}>আবার চেষ্টা করুন</Button>
      </div>
    </main>
  );
}
