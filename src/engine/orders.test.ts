import { describe, expect, it } from "vitest";
import { GAME_CONFIG, EMPTY_UNITS, type Units } from "./combat";
import { orderDicePool, rollOrderDice, upkeepFor, canExchange, type OrderDie } from "./orders";
import { hashSeed } from "./rng";

const U = (infantry: number, cavalry: number, archers: number, commander: number): Units => ({
  ...EMPTY_UNITS,
  INFANTRY: infantry,
  CAVALRY: cavalry,
  ARCHERS: archers,
  COMMANDER: commander,
});

describe("pula kości rozkazów (§2.2)", () => {
  it("liczy bonus od kontrolowanych prowincji kluczowych", () => {
    expect(orderDicePool(0)).toBe(4);
    expect(orderDicePool(1)).toBe(4);
    expect(orderDicePool(2)).toBe(4);
    expect(orderDicePool(3)).toBe(5);
    expect(orderDicePool(5)).toBe(5);
  });

  it("nigdy nie przekracza sufitu maxOrderDice", () => {
    for (let k = 0; k <= 12; k += 1) {
      expect(orderDicePool(k)).toBeLessThanOrEqual(GAME_CONFIG.maxOrderDice);
    }
  });
});

describe("rzut ścianek (§2.1)", () => {
  it("zwraca tylko dozwolone ścianki", () => {
    const allowed = new Set(["MANEUVER", "RECRUIT", "ECONOMY", "COMMAND", "JOKER"]);
    rollOrderDice(hashSeed("tura-1"), 5).forEach((die) => {
      expect(allowed.has(die.face)).toBe(true);
      expect(die.fromExchange).toBe(false);
      expect(die.used).toBe(false);
    });
  });

  it("jest deterministyczne dla ziarna", () => {
    expect(rollOrderDice(hashSeed("tura-1"), 5)).toEqual(rollOrderDice(hashSeed("tura-1"), 5));
  });
});

describe("wymiana 2:1 (§2.3)", () => {
  const dice: OrderDie[] = [
    { id: "die_1", face: "MANEUVER", used: false, fromExchange: false },
    { id: "die_2", face: "MANEUVER", used: false, fromExchange: false },
    { id: "die_3", face: "COMMAND", used: true, fromExchange: false },
    { id: "die_4", face: "JOKER", used: false, fromExchange: true },
  ];

  it("wymaga dwóch niewykorzystanych kości, które nie powstały z wymiany", () => {
    expect(canExchange(dice, 0)).toBe(true);
  });

  it("blokuje przy wyczerpanym limicie", () => {
    expect(canExchange(dice, GAME_CONFIG.maxExchangesPerTurn)).toBe(false);
  });

  it("blokuje, gdy został tylko jeden kandydat", () => {
    expect(canExchange([dice[0], dice[2]], 0)).toBe(false);
  });
});

describe("utrzymanie (§4.3)", () => {
  it("sumuje koszty i zaokrągla w górę", () => {
    expect(upkeepFor(U(6, 2, 3, 1))).toEqual({ gold: 2, supplies: 8 });
  });

  it("piechota i strzelcy nie kosztują złota", () => {
    expect(upkeepFor(U(4, 0, 4, 0)).gold).toBe(0);
    expect(upkeepFor(U(4, 0, 4, 0)).supplies).toBe(4);
  });
});
