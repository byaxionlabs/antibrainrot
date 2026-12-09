export const L4_ROWS = 6;
export const L4_COLS = 7;

/** 0 empty, 1 first player, 2 second player. */
export type L4Cell = 0 | 1 | 2;

export interface LineFourSetup {
  rows: number;
  cols: number;
  turnMs: number;
  /** Seat (1 or 2) per player id. Seat 1 moves first. */
  seats: Record<string, 1 | 2>;
}

export interface LineFourView {
  /** Row-major, row 0 is the top row. */
  board: L4Cell[];
  turn: string;
  turnEndsAt: number;
  /** Cell index of the most recent disc. */
  last: number | null;
  winLine: number[] | null;
  moves: number;
}

export interface LineFourMove {
  col: number;
}
