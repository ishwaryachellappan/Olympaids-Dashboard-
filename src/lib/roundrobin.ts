export type Pairing = { round: number; a: number; b: number };

// Circle method: every team plays every other team once.
// An odd number of teams gets a "bye" each round (-1 is the empty slot).
export function roundRobin(n: number): Pairing[] {
  if (!Number.isInteger(n) || n < 2) return [];
  let arr: number[] = Array.from({ length: n }, (_, i) => i);
  if (n % 2 === 1) arr.push(-1);
  const m = arr.length;
  const out: Pairing[] = [];
  for (let r = 0; r < m - 1; r++) {
    for (let i = 0; i < m / 2; i++) {
      const x = arr[i];
      const y = arr[m - 1 - i];
      if (x !== -1 && y !== -1) out.push({ round: r + 1, a: x, b: y });
    }
    arr = [arr[0], arr[m - 1], ...arr.slice(1, m - 1)];
  }
  return out;
}

export type ScheduleOpts = {
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  minutes: number;   // length of one fixture slot
  gap: number;       // rest between slots
  courts: number;    // fixtures that can run at the same time
  venue: string;
};

export type Planned = Pairing & { date: string; time: string; venue: string };

// Each round gets its own day, so no team ever plays twice at the same time.
export function buildSchedule(pairs: Pairing[], o: ScheduleOpts): Planned[] {
  const [h, mi] = o.startTime.split(":").map(Number);
  const base = h * 60 + mi;
  const used = new Map<number, number>();
  const pad = (n: number) => String(n).padStart(2, "0");

  return pairs.map((p) => {
    const k = used.get(p.round) ?? 0;
    used.set(p.round, k + 1);
    const slot = Math.floor(k / o.courts);
    const court = (k % o.courts) + 1;
    const t = base + slot * (o.minutes + o.gap);
    if (t + o.minutes > 24 * 60) {
      throw new Error("Too many fixtures in one day for these settings. Add courts or shorten the match length");
    }
    const d = new Date(o.startDate + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + p.round - 1);
    return {
      ...p,
      date: d.toISOString().slice(0, 10),
      time: `${pad(Math.floor(t / 60))}:${pad(t % 60)}`,
      venue: o.courts > 1 ? `${o.venue} · Court ${court}` : o.venue,
    };
  });
}