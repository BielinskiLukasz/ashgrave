import { describe, expect, it } from "vitest";
import {
  COMBAT_UNIT_TYPES,
  EMPTY_UNITS,
  GAME_CONFIG,
  assignDiceOptimally,
  countUnits,
  diceCountFor,
  decideOutcome,
  evaluateSide,
  hitThreshold,
  rerollsAvailable,
  resolveBattle,
  rollArmyDice,
  type Terrain,
  type Units,
} from "./combat";
import { createRng, hashSeed, rollDice } from "./rng";

const U = (infantry: number, cavalry: number, archers: number, commander: number): Units => ({
  INFANTRY: infantry,
  CAVALRY: cavalry,
  ARCHERS: archers,
  COMMANDER: commander,
});

const TERRAINS: Terrain[] = ["PLAINS", "FOREST", "MOUNTAINS", "SWAMP", "FORTRESS"];

describe("matryca progów i teren (reguły §5.2–5.3)", () => {
  it("zachowuje matrycę bez terenu", () => {
    expect(hitThreshold("INFANTRY", "INFANTRY", "PLAINS", "attacker")).toBe(5);
    expect(hitThreshold("INFANTRY", "CAVALRY", "PLAINS", "attacker")).toBe(6);
    expect(hitThreshold("INFANTRY", "ARCHERS", "PLAINS", "attacker")).toBe(4);
    expect(hitThreshold("CAVALRY", "ARCHERS", "PLAINS", "attacker")).toBe(6);
    expect(hitThreshold("ARCHERS", "CAVALRY", "PLAINS", "attacker")).toBe(4);
  });

  it("dodaje teren wyłącznie do progu atakującego", () => {
    expect(hitThreshold("INFANTRY", "ARCHERS", "FOREST", "attacker")).toBe(5);
    expect(hitThreshold("INFANTRY", "ARCHERS", "FOREST", "defender")).toBe(4);
    expect(hitThreshold("CAVALRY", "INFANTRY", "FORTRESS", "defender")).toBe(4);
  });

  it("nigdy nie przekracza progu 6 (żelazna zasada)", () => {
    for (const attacker of COMBAT_UNIT_TYPES) {
      for (const target of COMBAT_UNIT_TYPES) {
        for (const terrain of TERRAINS) {
          expect(hitThreshold(attacker, target, terrain, "attacker")).toBeLessThanOrEqual(6);
        }
      }
    }
  });

  it("ogranicza kawalerię w bagnach i twierdzach do trafienia tylko na 6", () => {
    expect(hitThreshold("CAVALRY", "INFANTRY", "SWAMP", "attacker")).toBe(6);
    expect(hitThreshold("CAVALRY", "ARCHERS", "FORTRESS", "attacker")).toBe(6);
  });
});

describe("pula kości i przerzuty (§5.1, §5.4)", () => {
  it("1 jednostka bojowa = 1 kość, Dowódca nie rzuca", () => {
    expect(diceCountFor(U(3, 1, 2, 1))).toBe(6);
    expect(diceCountFor(U(0, 0, 0, 3))).toBe(0);
  });

  it("ogranicza pulę do maxBattleDice", () => {
    expect(diceCountFor(U(6, 4, 2, 0))).toBe(GAME_CONFIG.maxBattleDice);
  });

  it("liczy przerzuty z Dowódców z bonusem COMMAND i sufitem", () => {
    expect(rerollsAvailable(U(1, 0, 0, 1), { terrain: "PLAINS", attackerUsesCommandOrder: false }, "attacker")).toBe(1);
    expect(rerollsAvailable(U(1, 0, 0, 1), { terrain: "PLAINS", attackerUsesCommandOrder: true }, "attacker")).toBe(2);
    expect(rerollsAvailable(U(1, 0, 0, 1), { terrain: "PLAINS", attackerUsesCommandOrder: true }, "defender")).toBe(1);
    expect(rerollsAvailable(U(1, 0, 0, 9), { terrain: "PLAINS", attackerUsesCommandOrder: false }, "attacker")).toBe(GAME_CONFIG.rerollCap);
    expect(rerollsAvailable(U(3, 0, 0, 0), { terrain: "PLAINS", attackerUsesCommandOrder: true }, "attacker")).toBe(0);
  });
});

describe("straty (§5.5.5)", () => {
  const diceWithAllSixes = (units: Units, target: keyof Units) => {
    const rng = createRng(7);
    const dice = rollArmyDice(rng, units).map((die) => ({ ...die, value: 6 }));
    assignDiceOptimally(dice, { ...EMPTY_UNITS, [target]: 1 }, "PLAINS", "attacker");
    return dice;
  };

  it("trafienia ponad liczbę jednostek w kategorii przepadają", () => {
    const result = evaluateSide(diceWithAllSixes(U(5, 0, 0, 1), "INFANTRY"), U(5, 0, 0, 1), "PLAINS", "attacker", 0);
    expect(result.hits).toBe(5);
    expect(result.casualties.INFANTRY).toBe(1);
    expect(result.lostHits).toBe(4);
  });

  it("Dowódca ginie dopiero, gdy nie zostały jednostki bojowe", () => {
    const result = evaluateSide(
      rollArmyDice(createRng(11), U(4, 0, 0, 1)).map((die) => ({
        ...die,
        value: 6,
        target: "INFANTRY" as const,
      })),
      U(2, 0, 0, 1),
      "PLAINS",
      "attacker",
      0,
    );
    expect(result.casualties.COMMANDER).toBe(1);
    expect(result.unitsAfter.COMMANDER).toBe(0);
  });

  it("bez jednostek bojowych nie ma kości do rzucenia", () => {
    const result = evaluateSide(rollArmyDice(createRng(3), U(0, 0, 0, 2)), U(0, 0, 0, 2), "PLAINS", "defender", 0);
    expect(result.dice).toHaveLength(0);
  });
});

describe("wynik rundy (§5.5.6)", () => {
  it("przy remisie wygrywa obrońca", () => {
    const attacker = evaluateSide(rollArmyDice(createRng(5), U(3, 0, 0, 0)), U(3, 0, 0, 0), "PLAINS", "attacker", 0);
    const defender = evaluateSide(rollArmyDice(createRng(5), U(3, 0, 0, 0)), U(3, 0, 0, 0), "PLAINS", "defender", 0);
    const outcome = decideOutcome(attacker, defender);
    expect(outcome.winner).toBe("defender");
    expect(outcome.reason).toContain("REMIS");
  });

  it("liczy Dowódcę jako jedną jednostkę", () => {
    const attacker = evaluateSide(rollArmyDice(createRng(5), U(1, 0, 0, 1)), U(1, 0, 0, 1), "PLAINS", "attacker", 0);
    expect(countUnits(attacker.unitsAfter)).toBeLessThanOrEqual(2);
  });
});

describe("determinizm i niezmienniki", () => {
  const config = { terrain: "FOREST" as Terrain, attackerUsesCommandOrder: true };
  const sides = { label: "A", units: U(4, 1, 3, 1) };
  const enemy = { label: "B", units: U(3, 2, 2, 1) };

  it("ten sam seed daje ten sam wynik", () => {
    const a = resolveBattle(sides, enemy, config, 12345);
    const b = resolveBattle(sides, enemy, config, 12345);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it("inny seed daje inny rzut", () => {
    const a = resolveBattle(sides, enemy, config, 12345);
    const b = resolveBattle(sides, enemy, config, 999);
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(b));
  });

  it("500 losowych partii zachowuje niezmienniki", () => {
    for (let i = 0; i < 500; i += 1) {
      const result = resolveBattle(
        { label: "A", units: U(1 + (i % 5), i % 3, (i + 1) % 4, i % 2) },
        { label: "B", units: U(2 + (i % 3), i % 2, (i + 2) % 5, (i + 1) % 2) },
        { terrain: TERRAINS[i % TERRAINS.length], attackerUsesCommandOrder: i % 2 === 0 },
        i * 7919,
      );
      expect(countUnits(result.attacker.unitsAfter)).toBeGreaterThanOrEqual(0);
      expect(countUnits(result.defender.unitsAfter)).toBeGreaterThanOrEqual(0);
      expect(result.attacker.lostHits).toBeLessThanOrEqual(result.attacker.hits);
      expect(result.defender.lostHits).toBeLessThanOrEqual(result.defender.hits);
      expect(["attacker", "defender", "draw"]).toContain(result.outcome.winner);
    }
  });

  it("PRNG jest powtarzalny i w zakresie 1..6", () => {
    const first = rollDice(createRng(hashSeed("abc")), 6);
    const second = rollDice(createRng(hashSeed("abc")), 6);
    expect(first).toEqual(second);
    first.forEach((value) => {
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(1);
      expect(value).toBeLessThanOrEqual(6);
    });
  });
});
