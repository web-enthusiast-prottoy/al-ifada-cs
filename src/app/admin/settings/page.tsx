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
    <main className="mx-auto w-full max-w-[1248px] space-y-5 px-4 py-6 sm:px-6 sm:py-9 lg:px-9">
      <h1 className="text-[29px] leading-tight text-acs-emerald-950 sm:text-4xl">সেটিংস</h1>
      <SettingsForm settings={settings} />
    </main>
  );
}
