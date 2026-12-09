import { lineFour } from './line-four';
import { mathSprint } from './math-sprint';
import type { GameEngine } from './types';

// Register every playable game here.
const engines = [mathSprint, lineFour] as GameEngine[];

const byId = new Map(engines.map((e) => [e.id, e]));

export const getEngine = (id: string): GameEngine | undefined => byId.get(id);
