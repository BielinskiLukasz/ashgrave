/**
 * PRNG (mulberry32) — ten sam typ generatora, ktory plan przewiduje dla silnika
 * (`rngState` dla gry, `aiRngState` dla szumu botow). Dzieki niemu cala logika
 * dziala po stronie przegladarki, bez zadnego backendu, i jest powtarzalna
 * dla danego seeda (replay + testy "zlotych seedow").
 */
export type Rng = () => number;

export function createRng(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rollDie(rng: Rng): number {
  return 1 + Math.floor(rng() * 6);
}

export function rollDice(rng: Rng, count: number): number[] {
  return Array.from({ length: count }, () => rollDie(rng));
}

/** Stabilny hash tekstu -> 32-bitowe ziarno (pole "seed" w UI). */
export function hashSeed(text: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
