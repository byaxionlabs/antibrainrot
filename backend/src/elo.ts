import { tuning } from './config';

/** New rating for a player rated `own` who scored `score` (1 win, 0.5 draw, 0 loss). */
export function nextRating(own: number, opponent: number, score: 0 | 0.5 | 1): number {
  const expected = 1 / (1 + 10 ** ((opponent - own) / 400));
  return Math.round(own + tuning.eloK * (score - expected));
}
