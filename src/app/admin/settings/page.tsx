import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAuthenticatedUser } from "@/lib/auth";
import { getPortalSettings } from "@/lib/portal-settings";
import { SettingsForm } from "./settings-form";

export default async function PortalSettingsPage() {
  const admin = await getAuthenticatedUser();
  if (!admin) redirect("/login");
  if (admin.role !== "ADMIN" || admin.status !== "ACTIVE") redirect("/admin");
  const settings = await getPortalSettings();

  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-8 sm:px-8">
      <Link href="/admin" className="inline-flex min-h-11 items-center gap-2 rounded text-sm font-semibold text-acs-emerald-800 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> অ্যাডমিন প্যানেলে ফিরুন
      </Link>
      <h1 className="text-2xl text-acs-emerald-950 sm:text-3xl">সদস্য পোর্টালের সেটিংস</h1>
      <SettingsForm settings={settings} />
    </main>
  );
}
