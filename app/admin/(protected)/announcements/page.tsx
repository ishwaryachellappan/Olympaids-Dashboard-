import AnnouncementsManager from "@/components/AnnouncementsManager";
import { requireAdmin } from "@/lib/session";
import { getAdminChampionship, getAdminNotices } from "@/lib/admin-queries";

export const dynamic = "force-dynamic";

export default async function AnnouncementsAdmin() {
  await requireAdmin();
  const c = await getAdminChampionship();
  const notices = c ? await getAdminNotices(c.id) : [];
  return (
    <div>
      <header className="border-b border-gray-200 bg-white px-8 py-4">
        <p className="text-sm text-[#64748B]">Admin / Announcements</p>
        <h1 className="mt-1 text-2xl font-bold">Announcements</h1>
      </header>
      <main className="p-8">
        {c ? <AnnouncementsManager notices={notices} /> : <p className="text-[#64748B]">Create a championship first.</p>}
      </main>
    </div>
  );
}