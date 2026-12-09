// The game catalog: one entry per game. Both the server and the client read
// this, so adding a game starts here. `status: 'soon'` entries are roadmap
// placeholders shown in the lobby; they have no engine yet.

export type GameCategory = 'math' | 'strategy' | 'puzzle' | 'memory' | 'word' | 'reflex';

/** race: everyone plays at once against a clock. turns: players alternate. */
export type GameKind = 'race' | 'turns';

export interface GameMeta {
  id: string;
  name: string;
  tagline: string;
  category: GameCategory;
  kind: GameKind;
  status: 'live' | 'soon';
  /** Short symbol drawn as the card art. */
  glyph: string;
  howTo: string[];
}

export const CATEGORIES: { id: GameCategory; label: string; color: string }[] = [
  { id: 'math', label: 'Math', color: '#b8f53d' },
  { id: 'strategy', label: 'Strategy', color: '#8f7bff' },
  { id: 'puzzle', label: 'Puzzle', color: '#3dd6f5' },
  { id: 'memory', label: 'Memory', color: '#ff7ac6' },
  { id: 'word', label: 'Word', color: '#ffc53d' },
  { id: 'reflex', label: 'Reflex', color: '#ff6b57' },
];

export const categoryColor = (c: GameCategory): string =>
  CATEGORIES.find((x) => x.id === c)?.color ?? '#b8f53d';

const soon = (
  id: string,
  name: string,
  tagline: string,
  category: GameCategory,
  kind: GameKind,
  glyph: string,
): GameMeta => ({ id, name, tagline, category, kind, glyph, status: 'soon', howTo: [] });

export const GAMES: GameMeta[] = [
  {
    id: 'math-sprint',
    name: 'Math Sprint',
    tagline: '60 seconds. Same questions. Fastest brain wins.',
    category: 'math',
    kind: 'race',
    status: 'live',
    glyph: '7×8',
    howTo: [
      'You and your opponent get the same questions in the same order.',
      'Type the answer. The next question appears the instant you are right.',
      'No penalty for a wrong digit. Most correct answers in 60 seconds wins.',
    ],
  },
  {
    id: 'line-four',
    name: 'Line of Four',
    tagline: 'Drop discs. Connect four in a row before they do.',
    category: 'strategy',
    kind: 'turns',
    status: 'live',
    glyph: '●●●●',
    howTo: [
      'Take turns dropping a disc into any column.',
      'First to line up four horizontally, vertically or diagonally wins.',
      'You have 20 seconds per move. Run out and you lose.',
    ],
  },

  soon('make-the-number', 'Make the Number', 'Four digits, one target, any operators.', 'math', 'race', '=24'),
  soon('number-chain', 'Number Chain', 'Keep a running total in your head.', 'math', 'race', '+−+'),
  soon('estimate', 'Ballpark', 'Closest estimate takes the round.', 'math', 'race', '≈'),
  soon('fraction-clash', 'Fraction Clash', 'Which is bigger? Decide in a blink.', 'math', 'race', '⅔'),

  soon('dots-boxes', 'Dots & Boxes', 'Close the box, take the square.', 'strategy', 'turns', '▢'),
  soon('reversi', 'Reversi', 'Flank, flip and own the board.', 'strategy', 'turns', '◐'),
  soon('nim', 'Last Stone', 'Take stones. Do not take the last one.', 'strategy', 'turns', '∴'),
  soon('checkers', 'Checkers', 'The classic jump-and-capture duel.', 'strategy', 'turns', '⛂'),
  soon('hex', 'Hex Bridge', 'Connect your two sides first.', 'strategy', 'turns', '⬡'),

  soon('sudoku-race', 'Sudoku Race', 'Same grid, two solvers, one winner.', 'puzzle', 'race', '9'),
  soon('slide-tiles', 'Slide Tiles', 'Unscramble the board in fewer moves.', 'puzzle', 'race', '▦'),
  soon('flip-grid', 'Flip Grid', 'Turn every light off.', 'puzzle', 'race', '◩'),
  soon('nonogram', 'Pixel Logic', 'Fill the picture from the clues.', 'puzzle', 'race', '▤'),
  soon('maze-dash', 'Maze Dash', 'Find the exit before your rival.', 'puzzle', 'race', '╬'),

  soon('pair-flip', 'Pair Flip', 'Remember where the twins are hiding.', 'memory', 'turns', '❖'),
  soon('sequence', 'Sequence Recall', 'Repeat the pattern. It keeps growing.', 'memory', 'race', '⋯'),
  soon('grid-flash', 'Grid Flash', 'A flash of tiles. Rebuild it from memory.', 'memory', 'race', '▣'),

  soon('anagram', 'Anagram Clash', 'Untangle the letters first.', 'word', 'race', 'Aa'),
  soon('word-ladder', 'Word Ladder', 'Change one letter at a time.', 'word', 'race', '≡'),
  soon('missing-vowels', 'No Vowels', 'Rd th wrd wtht vwls.', 'word', 'race', 'bcd'),

  soon('tap-order', 'Tap Order', 'Hit the numbers in order, at speed.', 'reflex', 'race', '123'),
  soon('color-clash', 'Color Clash', 'Read the ink, not the word.', 'reflex', 'race', '◍'),
];

export const getGame = (id: string): GameMeta | undefined => GAMES.find((g) => g.id === id);
export const LIVE_GAMES = GAMES.filter((g) => g.status === 'live');
