import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "./admin-session";
import { AdminNavigation } from "./admin-navigation";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getAdminSession();
  if (user?.status !== "ACTIVE" || (user.role !== "ADMIN" && user.role !== "MANAGER")) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-acs-paper">
      <AdminNavigation isAdmin={user.role === "ADMIN"} />
      {children}
    </div>
  );
}
