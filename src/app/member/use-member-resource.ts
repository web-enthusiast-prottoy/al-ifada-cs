"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function useMemberResource<T>(url: string, enabled: boolean, initial?: T, forbiddenRedirect?: string) {
  const router = useRouter();
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ revision: number; data: T | null } | null>(
    initial === undefined ? null : { revision: 0, data: initial },
  );
  const loading = enabled && result?.revision !== revision;

  useEffect(() => {
    if (!loading) return;
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(url, { cache: "no-store", signal: controller.signal });
        if (controller.signal.aborted) return;
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        if (response.status === 403 && forbiddenRedirect) {
          router.replace(forbiddenRedirect);
          return;
        }
        if (!response.ok) throw new Error("Request failed");
        const data: T = await response.json();
        if (!controller.signal.aborted) setResult({ revision, data });
      } catch {
        if (!controller.signal.aborted) setResult({ revision, data: null });
      }
    }

    void load();
    return () => controller.abort();
  }, [forbiddenRedirect, loading, revision, router, url]);

  return {
    data: result?.data,
    loading,
    failed: !loading && result?.data === null,
    reload: () => setRevision((value) => value + 1),
    update: (change: (data: T) => T) => setResult((current) => current?.data == null
      ? current
      : { ...current, data: change(current.data) }),
  };
}
