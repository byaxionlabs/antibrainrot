export interface MathQuestion {
  text: string;
  answer: number;
}

export interface MathSprintSetup {
  questions: MathQuestion[];
  durationMs: number;
}

export interface MathSprintView {
  /** Correct answers per player. A player's score is also their question index. */
  scores: Record<string, number>;
  endsAt: number;
}

export interface MathSprintMove {
  index: number;
  answer: number;
}
