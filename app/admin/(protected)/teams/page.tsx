import TeamsManager from "@/components/TeamsManager";
import { requireAdmin } from "@/lib/session";
import { getAdminChampionship, getAdminTeamList } from "@/lib/admin-queries";

export const dynamic = "force-dynamic";

export default async function TeamsAdmin() {
  await requireAdmin();
  const c = await getAdminChampionship();
  const teams = c ? await getAdminTeamList(c.id) : [];
  return (
    <div>
      <header className="border-b border-gray-200 bg-white px-8 py-4">
        <p className="text-sm text-[#64748B]">Admin / Teams</p>
        <h1 className="mt-1 text-2xl font-bold">Teams</h1>
      </header>
      <main className="p-8">
        {c ? <TeamsManager teams={teams} /> : <p className="text-[#64748B]">Create a championship first.</p>}
      </main>
    </div>
  );
}