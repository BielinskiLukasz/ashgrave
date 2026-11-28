/**
 * Kosci rozkazow (pkt 2 regul) + wymiana 2:1 + utrzymanie (pkt 4.3).
 * Czyste funkcje — ten sam kod obsluguje czlowieka w UI i bota w symulacji.
 */
import { GAME_CONFIG, type UnitType, type Units } from "./combat";
import { createRng } from "./rng";

export type OrderFace = "MANEUVER" | "RECRUIT" | "ECONOMY" | "COMMAND" | "JOKER";
export type OrderType = "MOVE" | "ATTACK" | "RECRUIT_UNITS" | "DEVELOP_PROVINCE";

export const FACE_LABEL: Record<OrderFace, string> = {
  MANEUVER: "Manewr",
  RECRUIT: "Rekrutacja",
  ECONOMY: "Ekonomia",
  COMMAND: "Dowodzenie",
  JOKER: "Korona",
};

export const FACE_HINT: Record<OrderFace, string> = {
  MANEUVER: "MOVE — wejscie bez bitwy",
  RECRUIT: "RECRUIT_UNITS — 2 jednostki",
  ECONOMY: "DEVELOP_PROVINCE — 3 zlota",
  COMMAND: "ATTACK + przerzut Dowodcy",
  JOKER: "dowolny rozkaz",
};

/** Scianki z wagami na k6 (MANEUVER ma wage 2). */
export const FACE_TABLE: OrderFace[] = [
  "MANEUVER",
  "MANEUVER",
  "RECRUIT",
  "ECONOMY",
  "COMMAND",
  "JOKER",
];

export const ORDERS_FOR_FACE: Record<OrderFace, OrderType[]> = {
  MANEUVER: ["MOVE"],
  RECRUIT: ["RECRUIT_UNITS"],
  ECONOMY: ["DEVELOP_PROVINCE"],
  COMMAND: ["ATTACK"],
  JOKER: ["MOVE", "ATTACK", "RECRUIT_UNITS", "DEVELOP_PROVINCE"],
};

export type OrderDie = {
  id: string;
  face: OrderFace;
  used: boolean;
  fromExchange: boolean;
};

/** pkt 2.2 — rozmiar puli: min(base + floor(max(0, K-1)/2), maxOrderDice). */
export function orderDicePool(keyProvincesControlled: number): number {
  const bonus = Math.floor(Math.max(0, keyProvincesControlled - 1) / 2);
  return Math.min(GAME_CONFIG.baseOrderDice + bonus, GAME_CONFIG.maxOrderDice);
}

export function rollOrderDice(seed: number, count: number): OrderDie[] {
  const rng = createRng(seed);
  return Array.from({ length: count }, (_, i) => ({
    id: `die_${i + 1}`,
    face: FACE_TABLE[Math.floor(rng() * FACE_TABLE.length)],
    used: false,
    fromExchange: false,
  }));
}

/** pkt 4.3 — utrzymanie: koszt sumowany na frakcji, zaokraglany w gore. */
export function upkeepFor(units: Units): { gold: number; supplies: number } {
  let gold = units.INFANTRY * 0 + units.ARCHERS * 0 + units.CAVALRY * 0.5 + units.COMMANDER * 1;
  let supplies =
    units.INFANTRY * 0.5 + units.ARCHERS * 0.5 + units.CAVALRY * 1 + units.COMMANDER * 1;
  return { gold: Math.ceil(gold), supplies: Math.ceil(supplies) };
}

export function canExchange(dice: OrderDie[], exchangesUsed: number): boolean {
  if (exchangesUsed >= GAME_CONFIG.maxExchangesPerTurn) return false;
  const candidates = dice.filter((d) => !d.used && !d.fromExchange);
  return candidates.length >= 2;
}

/** Wynik siły (pkt 6.2). */
export function powerScore(units: Units, resources: { gold: number; people: number; supplies: number }): number {
  const types: UnitType[] = ["INFANTRY", "CAVALRY", "ARCHERS", "COMMANDER"];
  const unitsValue = types.reduce((sum, t) => sum + units[t] * UNIT_POWER[t], 0);
  const resourcesValue = Math.floor((resources.gold + resources.people + resources.supplies) / 3);
  return unitsValue + resourcesValue;
}

const UNIT_POWER: Record<UnitType, number> = {
  INFANTRY: 2,
  CAVALRY: 3,
  ARCHERS: 2,
  COMMANDER: 4,
};
