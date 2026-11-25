import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/auth";
import { AdminNavigation } from "./admin-navigation";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getAuthenticatedUser();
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
