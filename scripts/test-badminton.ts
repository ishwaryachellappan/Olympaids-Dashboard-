import { validateGame, isGameComplete, evaluateMatch } from "../src/lib/badminton";

const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  console.log(ok ? "PASS" : "FAIL", name, ok ? "" : `got ${JSON.stringify(got)}`);
};

eq("21-15 valid", validateGame(21, 15), null);
eq("21-15 complete", isGameComplete(21, 15), true);
eq("21-20 in progress", isGameComplete(21, 20), false);
eq("22-20 complete", isGameComplete(22, 20), true);
eq("30-29 complete", isGameComplete(30, 29), true);
eq("25-10 invalid", validateGame(25, 10) !== null, true);
eq("31-5 invalid", validateGame(31, 5) !== null, true);
eq("30-30 invalid", validateGame(30, 30) !== null, true);
eq("2-0 winner A", evaluateMatch([{ a: 21, b: 10 }, { a: 21, b: 12 }]).winner, "A");
eq("1-1 no winner", evaluateMatch([{ a: 21, b: 10 }, { a: 15, b: 21 }]).winner, null);
eq("3rd game after 2-0 rejected", evaluateMatch([{ a: 21, b: 10 }, { a: 21, b: 12 }, { a: 5, b: 3 }]).error !== null, true);
eq("skipping unfinished game rejected", evaluateMatch([{ a: 14, b: 12 }, { a: 5, b: 3 }]).error !== null, true);