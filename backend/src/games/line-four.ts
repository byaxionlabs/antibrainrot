import { L4_COLS as COLS, L4_ROWS as ROWS } from '../../../shared/games/line-four';
import type { L4Cell, LineFourSetup, LineFourView } from '../../../shared/games/line-four';
import type { ResultReason } from '../../../shared/protocol';
import { isObject } from './types';
import type { GameEngine, Rng } from './types';

const TURN_MS = 20_000;
const DIRECTIONS: [number, number][] = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

interface State {
  /** Seat order: players[0] is seat 1 and moves first. */
  players: [string, string];
  board: L4Cell[];
  turn: 0 | 1;
  turnEndsAt: number;
  last: number | null;
  winLine: number[] | null;
  moves: number;
  result: { winnerId: string | null; reason: ResultReason } | null;
}

const at = (board: L4Cell[], r: number, c: number): L4Cell | -1 =>
  r < 0 || r >= ROWS || c < 0 || c >= COLS ? -1 : board[r * COLS + c]!;

/** Row a disc dropped in `col` would land on, or -1 if the column is full. */
function landingRow(board: L4Cell[], col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) if (board[r * COLS + col] === 0) return r;
  return -1;
}

/** The four (or more) cells through (r, c) that make a line, if any. */
function lineThrough(board: L4Cell[], r: number, c: number): number[] | null {
  const seat = at(board, r, c);
  if (seat <= 0) return null;
  for (const [dr, dc] of DIRECTIONS) {
    const cells = [r * COLS + c];
    for (const sign of [1, -1]) {
      let rr = r + dr * sign;
      let cc = c + dc * sign;
      while (at(board, rr, cc) === seat) {
        cells.push(rr * COLS + cc);
        rr += dr * sign;
        cc += dc * sign;
      }
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

/** Would `seat` win by playing `col`? Leaves the board unchanged. */
function winsAt(board: L4Cell[], col: number, seat: 1 | 2): boolean {
  const r = landingRow(board, col);
  if (r < 0) return false;
  board[r * COLS + col] = seat;
  const won = lineThrough(board, r, col) !== null;
  board[r * COLS + col] = 0;
  return won;
}

function chooseBotColumn(board: L4Cell[], seat: 1 | 2, rng: Rng): number {
  const foe: 1 | 2 = seat === 1 ? 2 : 1;
  const open = Array.from({ length: COLS }, (_, c) => c).filter((c) => landingRow(board, c) >= 0);

  const win = open.find((c) => winsAt(board, c, seat));
  if (win !== undefined) return win;
  const block = open.find((c) => winsAt(board, c, foe));
  if (block !== undefined) return block;

  // Avoid moves that hand the opponent a win directly on top of our disc.
  const safe = open.filter((c) => {
    const r = landingRow(board, c);
    board[r * COLS + c] = seat;
    const gift = winsAt(board, c, foe);
    board[r * COLS + c] = 0;
    return !gift;
  });
  const pool = safe.length ? safe : open;

  // Prefer the centre, with enough noise to stay beatable.
  let best = pool[0]!;
  let bestScore = -Infinity;
  for (const c of pool) {
    const score = -Math.abs(c - 3) + rng() * 2.5;
    if (score > bestScore) [best, bestScore] = [c, score];
  }
  return best;
}

export const lineFour: GameEngine<State> = {
  id: 'line-four',

  create({ players, startsAt, rng }) {
    const [a, b] = players as [string, string];
    return {
      players: rng() < 0.5 ? [a, b] : [b, a],
      board: new Array<L4Cell>(ROWS * COLS).fill(0),
      turn: 0,
      turnEndsAt: startsAt + TURN_MS,
      last: null,
      winLine: null,
      moves: 0,
      result: null,
    };
  },

  setup: (s): LineFourSetup => ({
    rows: ROWS,
    cols: COLS,
    turnMs: TURN_MS,
    seats: { [s.players[0]]: 1, [s.players[1]]: 2 },
  }),

  view: (s): LineFourView => ({
    board: s.board,
    turn: s.players[s.turn],
    turnEndsAt: s.turnEndsAt,
    last: s.last,
    winLine: s.winLine,
    moves: s.moves,
  }),

  move(s, playerId, move, now) {
    if (s.result || s.players[s.turn] !== playerId || now >= s.turnEndsAt) return false;
    if (!isObject(move) || !Number.isInteger(move.col)) return false;
    const col = move.col as number;
    if (col < 0 || col >= COLS) return false;
    const row = landingRow(s.board, col);
    if (row < 0) return false;

    const seat = (s.turn + 1) as 1 | 2;
    s.board[row * COLS + col] = seat;
    s.last = row * COLS + col;
    s.moves += 1;

    s.winLine = lineThrough(s.board, row, col);
    if (s.winLine) s.result = { winnerId: playerId, reason: 'line' };
    else if (s.moves === ROWS * COLS) s.result = { winnerId: null, reason: 'draw' };
    else {
      s.turn = s.turn === 0 ? 1 : 0;
      s.turnEndsAt = now + TURN_MS;
    }
    return true;
  },

  outcome(s, now) {
    if (s.result) return { over: true, ...s.result };
    if (now >= s.turnEndsAt) {
      return { over: true, winnerId: s.players[s.turn === 0 ? 1 : 0], reason: 'timeout' };
    }
    return { over: false };
  },

  scores(s) {
    const winner = s.result?.winnerId;
    return { [s.players[0]]: winner === s.players[0] ? 1 : 0, [s.players[1]]: winner === s.players[1] ? 1 : 0 };
  },

  nextDeadline: (s) => (s.result ? null : s.turnEndsAt),

  botDelay(s, botId, _now, rng) {
    if (s.result || s.players[s.turn] !== botId) return null;
    return 650 + rng() * 1100;
  },

  botMove(s, botId, rng) {
    const seat = s.players[0] === botId ? 1 : 2;
    return { col: chooseBotColumn(s.board, seat, rng) };
  },
};
