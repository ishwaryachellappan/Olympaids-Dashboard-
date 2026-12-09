import type { Metadata } from "next";
import AdminSidebar from "@/components/AdminSidebar";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = {
  title: "Admin Console",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="flex min-h-screen bg-[#F5F7FB]">
      <AdminSidebar username={admin.username} />
      <div className="flex-1 overflow-x-hidden">{children}</div>
    </div>
  );
}