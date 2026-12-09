import type { MathQuestion, MathSprintSetup, MathSprintView } from '../../../shared/games/math-sprint';
import { isObject, randInt } from './types';
import type { GameEngine, Rng } from './types';

const DURATION_MS = 60_000;
const QUESTION_COUNT = 200;

interface State {
  players: string[];
  questions: MathQuestion[];
  scores: Record<string, number>;
  endsAt: number;
}

/** Questions get harder every six answers, up to tier 4. */
function makeQuestion(rng: Rng, index: number): MathQuestion {
  const tier = Math.min(4, Math.floor(index / 6));
  const addMax = [20, 60, 150, 400, 900][tier]!;
  const mulMax = [0, 9, 12, 12, 15][tier]!;
  const ops = tier === 0 ? ['+', '-'] : ['+', '-', '×', '÷'];
  const op = ops[randInt(rng, 0, ops.length - 1)]!;

  if (op === '+') {
    const a = randInt(rng, 2, addMax);
    const b = randInt(rng, 2, addMax);
    return { text: `${a} + ${b}`, answer: a + b };
  }
  if (op === '-') {
    const a = randInt(rng, 2, addMax);
    const b = randInt(rng, 2, addMax);
    const [hi, lo] = a >= b ? [a, b] : [b, a];
    return { text: `${hi} − ${lo}`, answer: hi - lo };
  }
  if (op === '×') {
    // From tier 3, mix in two-digit × one-digit.
    const wide = tier >= 3 && rng() < 0.5;
    const a = wide ? randInt(rng, 13, tier === 4 ? 99 : 49) : randInt(rng, 2, mulMax);
    const b = wide ? randInt(rng, 3, 9) : randInt(rng, 2, mulMax);
    return { text: `${a} × ${b}`, answer: a * b };
  }
  const divisor = randInt(rng, 2, mulMax);
  const quotient = randInt(rng, 2, tier >= 3 ? 25 : 12);
  return { text: `${divisor * quotient} ÷ ${divisor}`, answer: quotient };
}

export const mathSprint: GameEngine<State> = {
  id: 'math-sprint',

  create({ players, startsAt, rng }) {
    const questions: MathQuestion[] = [];
    while (questions.length < QUESTION_COUNT) {
      const next = makeQuestion(rng, questions.length);
      if (next.text !== questions.at(-1)?.text) questions.push(next);
    }
    return {
      players,
      questions,
      scores: Object.fromEntries(players.map((p) => [p, 0])),
      endsAt: startsAt + DURATION_MS,
    };
  },

  setup: (s): MathSprintSetup => ({ questions: s.questions, durationMs: DURATION_MS }),

  view: (s): MathSprintView => ({ scores: s.scores, endsAt: s.endsAt }),

  move(s, playerId, move, now) {
    if (now >= s.endsAt || !isObject(move)) return false;
    const index = s.scores[playerId];
    if (index === undefined || move.index !== index) return false;
    const question = s.questions[index];
    if (!question || move.answer !== question.answer) return false;
    s.scores[playerId] = index + 1;
    return true;
  },

  outcome(s, now) {
    const finishedAll = s.players.some((p) => s.scores[p]! >= s.questions.length);
    if (now < s.endsAt && !finishedAll) return { over: false };
    const [a, b] = s.players as [string, string];
    const diff = s.scores[a]! - s.scores[b]!;
    if (diff === 0) return { over: true, winnerId: null, reason: 'draw' };
    return { over: true, winnerId: diff > 0 ? a : b, reason: 'score' };
  },

  scores: (s) => ({ ...s.scores }),

  nextDeadline: (s) => s.endsAt,

  botDelay(s, botId, now, rng) {
    if (now >= s.endsAt) return null;
    // Slows down as questions get harder, like a person would.
    const tier = Math.min(4, Math.floor(s.scores[botId]! / 6));
    return 1300 + tier * 350 + rng() * 2200;
  },

  botMove(s, botId) {
    const index = s.scores[botId]!;
    return { index, answer: s.questions[index]?.answer };
  },
};
