const ADJ = ['Swift', 'Clever', 'Quiet', 'Bold', 'Lucky', 'Sharp', 'Calm', 'Witty', 'Brave', 'Nimble', 'Sly', 'Keen'];
const NOUN = ['Otter', 'Falcon', 'Panda', 'Lynx', 'Heron', 'Fox', 'Koala', 'Tiger', 'Owl', 'Gecko', 'Raven', 'Moose'];
const BOTS = ['Abacus', 'Quanta', 'Sigma', 'Vertex', 'Lemma', 'Modulo', 'Tensor', 'Cipher'];

const pick = <T>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)]!;

export const randomGuestName = (): string =>
  `${pick(ADJ)} ${pick(NOUN)} ${Math.floor(100 + Math.random() * 900)}`;

export const randomBotName = (): string => pick(BOTS);

/** Returns a cleaned display name, or null if it is not acceptable. */
export function cleanName(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const name = input
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return name.length >= 2 && name.length <= 20 ? name : null;
}
