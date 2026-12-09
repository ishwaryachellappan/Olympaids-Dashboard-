export default function Footer({ championship }: { championship: string }) {
  return (
    <footer className="mt-16 bg-[#0B1530] text-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-6 py-10 md:grid-cols-3">
        <div>
          <p className="text-lg font-bold">OLYMPIADS</p>
          <p className="mt-2 text-sm text-slate-300">
            The official public portal for {championship}: fixtures, live scores and standings.
          </p>
        </div>
        <div className="text-sm text-slate-300">
          <p className="mb-2 font-semibold text-white">Quick links</p>
          <p>Games · Teams · Fixtures · Results · Leaderboard</p>
        </div>
        <div className="text-sm text-slate-300">
          <p className="mb-2 font-semibold text-white">Contact</p>
          <p>Championship desk: info@olympiads-games.org</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-400">
        © {championship}. All match schedules and standings are official.
      </div>
    </footer>
  );
}