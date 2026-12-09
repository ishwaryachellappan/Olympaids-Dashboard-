import GamesManager from "@/components/GamesManager";
import { requireAdmin } from "@/lib/session";
import { getAdminChampionship, getGameAdminList, getActiveSports } from "@/lib/admin-queries";

export const dynamic = "force-dynamic";

export default async function GamesAdmin() {
  await requireAdmin();
  const c = await getAdminChampionship();
  const [games, sports] = c ? await Promise.all([getGameAdminList(c.id), getActiveSports()]) : [[], []];
  return (
    <div>
      <header className="border-b border-gray-200 bg-white px-8 py-4">
        <p className="text-sm text-[#64748B]">Admin / Games</p>
        <h1 className="mt-1 text-2xl font-bold">Games</h1>
      </header>
      <main className="p-8">
        {c ? <GamesManager games={games} sports={sports} /> : <p className="text-[#64748B]">Create a championship first.</p>}
      </main>
    </div>
  );
}