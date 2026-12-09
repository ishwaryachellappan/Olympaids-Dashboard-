import { roundRobin, buildSchedule } from "../src/lib/roundrobin";

const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(ok ? "PASS" : "FAIL", name, ok ? "" : `got ${JSON.stringify(got)}`);
};

const uniquePairs = (n: number) => {
  const seen = new Set(roundRobin(n).map((p) => [p.a, p.b].sort().join("-")));
  return seen.size === roundRobin(n).length;
};
const noDoubleBooking = (n: number) => {
  const byRound = new Map<number, number[]>();
  for (const p of roundRobin(n)) byRound.set(p.round, [...(byRound.get(p.round) ?? []), p.a, p.b]);
  return [...byRound.values()].every((t) => new Set(t).size === t.length);
};

eq("4 teams = 6 fixtures", roundRobin(4).length, 6);
eq("4 teams = 3 rounds", Math.max(...roundRobin(4).map((p) => p.round)), 3);
eq("8 teams = 28 fixtures", roundRobin(8).length, 28);
eq("8 teams = 7 rounds", Math.max(...roundRobin(8).map((p) => p.round)), 7);
eq("5 teams = 10 fixtures", roundRobin(5).length, 10);
eq("1 team = 0 fixtures", roundRobin(1).length, 0);
eq("no repeated pairing (8)", uniquePairs(8), true);
eq("no team twice in a round (8)", noDoubleBooking(8), true);
eq("no team twice in a round (5)", noDoubleBooking(5), true);

const s = buildSchedule(roundRobin(4), {
  startDate: "2027-03-16", startTime: "10:00", minutes: 60, gap: 0, courts: 1, venue: "Arena",
});
eq("round 1 first slot", [s[0].date, s[0].time], ["2027-03-16", "10:00"]);
eq("round 1 second slot", [s[1].date, s[1].time], ["2027-03-16", "11:00"]);
eq("round 2 is next day", s[2].date, "2027-03-17");

let tooMany = false;
try {
  buildSchedule(roundRobin(8), { startDate: "2027-03-16", startTime: "20:00", minutes: 60, gap: 0, courts: 1, venue: "A" });
} catch { tooMany = true; }
eq("overflowing the day is rejected", tooMany, true);