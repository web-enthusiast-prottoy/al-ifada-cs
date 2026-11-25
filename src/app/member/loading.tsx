"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MemberViewSkeleton } from "./member-skeleton";
import { getMemberView, type MemberView } from "./member-view";

export default function MemberLoading() {
  return <Suspense fallback={<MemberLoadingShell />}><MemberLoadingForView /></Suspense>;
}

function MemberLoadingForView() {
  return <MemberLoadingShell view={getMemberView(useSearchParams().get("view"))} />;
}

function MemberLoadingShell({ view }: { view?: MemberView }) {
  return (
    <div className="min-h-screen bg-acs-paper">
      <div aria-hidden="true" className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-[66px] max-w-[1248px] items-center justify-between gap-3 px-4 motion-safe:animate-pulse lg:h-[74px] lg:px-8">
          <div className="h-8 w-32 rounded-lg bg-slate-200/70" />
          <div className="hidden h-6 w-64 rounded-lg bg-slate-200/70 lg:block" />
          <div className="h-9 w-9 rounded-full bg-slate-200/70" />
        </div>
      </div>
      <main className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
        <MemberViewSkeleton view={view} />
      </main>
    </div>
  );
}
