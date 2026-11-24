import { redirect } from "next/navigation";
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
      <h1 className="text-2xl text-acs-emerald-950 sm:text-3xl">সদস্য পোর্টালের সেটিংস</h1>
      <SettingsForm settings={settings} />
    </main>
  );
}
