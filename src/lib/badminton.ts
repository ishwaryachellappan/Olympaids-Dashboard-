export type Game = { a: number; b: number; live?: boolean };

export const POINTS_TO_WIN = 21;
export const CAP = 30;
export const GAMES_TO_WIN = 2;
export const MAX_GAMES = 3;

// Returns an error message, or null if the score can legally exist
export function validateGame(a: number, b: number): string | null {
  if (!Number.isInteger(a) || !Number.isInteger(b)) return "Scores must be whole numbers";
  if (a < 0 || b < 0) return "Scores cannot be negative";
  if (a > CAP || b > CAP) return `A game cannot go above ${CAP}`;
  const hi = Math.max(a, b);
  const lo = Math.min(a, b);
  if (hi === CAP && lo === CAP) return "At 29-29 the next point wins, so 30-30 is not possible";
  if (hi > POINTS_TO_WIN && hi - lo > 2) {
    return "The game would already have ended. Above 21, the winning margin is exactly 2";
  }
  return null;
}

export function isGameComplete(a: number, b: number): boolean {
  const hi = Math.max(a, b);
  return hi === CAP || (hi >= POINTS_TO_WIN && Math.abs(a - b) >= 2);
}

export type MatchEvaluation = {
  error: string | null;
  wonA: number;
  wonB: number;
  winner: "A" | "B" | null;
  games: Game[]; // normalised: only the last unfinished game is flagged live
};

export function evaluateMatch(input: { a: number; b: number }[]): MatchEvaluation {
  const fail = (error: string): MatchEvaluation => ({
    error, wonA: 0, wonB: 0, winner: null, games: [],
  });

  if (input.length > MAX_GAMES) return fail(`A match has at most ${MAX_GAMES} games`);

  let wonA = 0;
  let wonB = 0;
  const games: Game[] = [];

  for (let i = 0; i < input.length; i++) {
    const { a, b } = input[i];
    const err = validateGame(a, b);
    if (err) return fail(`Game ${i + 1}: ${err}`);
    if (wonA === GAMES_TO_WIN || wonB === GAMES_TO_WIN) {
      return fail(`Game ${i + 1} cannot exist because the match was already decided`);
    }
    const complete = isGameComplete(a, b);
    if (!complete && i < input.length - 1) {
      return fail(`Game ${i + 1} must be finished before the next game`);
    }
    if (complete) (a > b ? wonA++ : wonB++);
    games.push(complete ? { a, b } : { a, b, live: true });
  }

  const winner = wonA === GAMES_TO_WIN ? "A" : wonB === GAMES_TO_WIN ? "B" : null;
  return { error: null, wonA, wonB, winner, games };
}