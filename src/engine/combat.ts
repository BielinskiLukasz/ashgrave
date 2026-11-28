/**
 * Fragment silnika walki z `dokladne_reguly_gry_v1_1.md` (pkt 5).
 * Sluzy w tej aplikacji jako dowod koncepcji: cala walka — pula kosci,
 * matryca progów, teren, przerzuty Dowodcy, jednoczesne straty, wynik i
 * odwrot — jest czysta funkcja na serializowalnych danych. Zero DOM, zero
 * sieci, wiec dokladnie taka logika uruchomi sie w statycznym bundlu na
 * GitHub Pages i w testach Vitest w Node.
 */
import { createRng, rollDie, type Rng } from "./rng";

export type UnitType = "INFANTRY" | "CAVALRY" | "ARCHERS" | "COMMANDER";
export type CombatUnitType = Exclude<UnitType, "COMMANDER">;
export type Terrain = "PLAINS" | "FOREST" | "MOUNTAINS" | "SWAMP" | "FORTRESS";

export type Units = Record<UnitType, number>;

export const COMBAT_UNIT_TYPES: CombatUnitType[] = ["INFANTRY", "CAVALRY", "ARCHERS"];

export const UNIT_LABEL: Record<UnitType, string> = {
  INFANTRY: "Piechota",
  CAVALRY: "Kawaleria",
  ARCHERS: "Strzelcy",
  COMMANDER: "Dowodca",
};

export const UNIT_SHORT: Record<UnitType, string> = {
  INFANTRY: "PIE",
  CAVALRY: "KAW",
  ARCHERS: "STR",
  COMMANDER: "DOW",
};

export const UNIT_ICON: Record<UnitType, string> = {
  INFANTRY: "🛡️",
  CAVALRY: "🐎",
  ARCHERS: "🏹",
  COMMANDER: "🎖️",
};

export const TERRAIN_LABEL: Record<Terrain, string> = {
  PLAINS: "Rowne",
  FOREST: "Las",
  MOUNTAINS: "Gory",
  SWAMP: "Bagna",
  FORTRESS: "Twierdza",
};

export const TERRAIN_ICON: Record<Terrain, string> = {
  PLAINS: "🌾",
  FOREST: "🌲",
  MOUNTAINS: "⛰️",
  SWAMP: "🜄",
  FORTRESS: "🏰",
};

/** pkt 5.2 — matryca progow trafienia (kosc trafia, gdy wynik >= prog). */
export const HIT_THRESHOLDS: Record<CombatUnitType, Record<CombatUnitType, number>> = {
  INFANTRY: { INFANTRY: 5, CAVALRY: 6, ARCHERS: 4 },
  CAVALRY: { INFANTRY: 4, CAVALRY: 5, ARCHERS: 6 },
  ARCHERS: { INFANTRY: 5, CAVALRY: 4, ARCHERS: 6 },
};

/** pkt 5.3 — teren modyfikuje WYLACZNIE progi atakujacego. */
export const TERRAIN_MOD: Record<
  Terrain,
  { attackerThresholdShift: number; cavalryHitsOnlyOnSix?: boolean; cavalryExtraShift?: number }
> = {
  PLAINS: { attackerThresholdShift: 0 },
  FOREST: { attackerThresholdShift: 1 },
  MOUNTAINS: { attackerThresholdShift: 2 },
  SWAMP: { attackerThresholdShift: 1, cavalryHitsOnlyOnSix: true },
  FORTRESS: { attackerThresholdShift: 2, cavalryExtraShift: 1 },
};

/** pkt 2.5 / 4.2 / 5.1 — stale z `gameConfig`. */
export const GAME_CONFIG = {
  maxBattleDice: 10,
  rerollCap: 3,
  recruitBatchSize: 2,
  maxCommandersPerFaction: 2,
  maxExchangesPerTurn: 2,
  baseOrderDice: 4,
  maxOrderDice: 5,
  developCost: 3,
  maxDevelopmentLevel: 3,
} as const;

export const RECRUIT_COST: Record<UnitType, { gold: number; people: number; supplies: number }> = {
  INFANTRY: { gold: 2, people: 1, supplies: 1 },
  CAVALRY: { gold: 4, people: 1, supplies: 2 },
  ARCHERS: { gold: 3, people: 1, supplies: 1 },
  COMMANDER: { gold: 6, people: 2, supplies: 2 },
};

export const UNIT_POWER: Record<UnitType, number> = {
  INFANTRY: 2,
  CAVALRY: 3,
  ARCHERS: 2,
  COMMANDER: 4,
};

export const EMPTY_UNITS: Units = { INFANTRY: 0, CAVALRY: 0, ARCHERS: 0, COMMANDER: 0 };

export function cloneUnits(units: Units): Units {
  return { ...units };
}

export function countUnits(units: Units): number {
  return COMBAT_UNIT_TYPES.reduce((sum, t) => sum + units[t], 0) + units.COMMANDER;
}

/** Dowodca liczy sie jako 1 jednostka przy ocenie wyniku (pkt 5.5.6). */
export function survivorScore(units: Units): number {
  return countUnits(units);
}

/**
 * Prog trafienia dla pary (atakujacy -> cel) z uwzglednieniem terenu.
 * Zasada zelazna: 6 trafia zawsze, wiec prog nigdy nie przekracza 6.
 */
export function hitThreshold(
  attacker: CombatUnitType,
  target: CombatUnitType,
  terrain: Terrain,
  side: "attacker" | "defender",
): number {
  let threshold = HIT_THRESHOLDS[attacker][target];
  if (side === "attacker") {
    const mod = TERRAIN_MOD[terrain];
    threshold += mod.attackerThresholdShift;
    if (attacker === "CAVALRY") {
      if (mod.cavalryExtraShift) threshold += mod.cavalryExtraShift;
      if (mod.cavalryHitsOnlyOnSix) threshold = 6;
    }
  }
  return Math.min(6, threshold);
}

export type BattleDie = {
  index: number;
  unitType: CombatUnitType;
  value: number;
  target: CombatUnitType | null;
  rerolled: boolean;
  previousValue?: number;
};

export type SideSetup = { label: string; units: Units };

export type BattleConfig = {
  terrain: Terrain;
  attackerUsesCommandOrder: boolean;
};

export type BattleOutcome = {
  winner: "attacker" | "defender" | "draw";
  reason: string;
  attackerSurvivors: number;
  defenderSurvivors: number;
};

export type SideResult = {
  label: string;
  unitsBefore: Units;
  unitsAfter: Units;
  dice: BattleDie[];
  diceCount: number;
  extraUnitsWithoutDice: number;
  rerollsAvailable: number;
  rerollsUsed: number;
  hits: number;
  lostHits: number;
  casualties: Partial<Record<UnitType, number>>;
};

export type BattleResult = {
  attacker: SideResult;
  defender: SideResult;
  outcome: BattleOutcome;
  attackerThresholdShift: number;
};

/** pkt 5.1 — pula kosci: 1 jednostka bojowa = 1 kosc, sufit `maxBattleDice`. */
export function diceCountFor(units: Units): number {
  return Math.min(COMBAT_UNIT_TYPES.reduce((sum, t) => sum + units[t], 0), GAME_CONFIG.maxBattleDice);
}

export function rollArmyDice(rng: Rng, units: Units): BattleDie[] {
  const slots: CombatUnitType[] = [];
  for (const type of COMBAT_UNIT_TYPES) {
    for (let i = 0; i < units[type]; i += 1) slots.push(type);
  }
  const limited = slots.slice(0, GAME_CONFIG.maxBattleDice);
  return limited.map((unitType, index) => ({
    index,
    unitType,
    value: rollDie(rng),
    target: null,
    rerolled: false,
  }));
}

/** pkt 5.4 — liczba dostepnych przerzutow: Dowodcy (sufit 3) + bonus COMMAND. */
export function rerollsAvailable(units: Units, config: BattleConfig, side: "attacker" | "defender"): number {
  const commanders = units.COMMANDER;
  if (commanders <= 0) return 0;
  const bonus = side === "attacker" && config.attackerUsesCommandOrder ? 1 : 0;
  return Math.min(commanders + bonus, GAME_CONFIG.rerollCap);
}

/**
 * Automatyczny (optymalny) przydzial kosc do kategorii celu — ten sam algorytm
 * uzywany przez bota i tryb AUTO. Kazda kosc idzie do kategorii o najnizszym
 * progu, ktora ma jeszcze zapas jednostek (trafienia ponad liczbe jednostek
 * przepadaja, wiec nie ma sensu ich tam kupic).
 */
export function assignDiceOptimally(
  dice: BattleDie[],
  enemy: Units,
  terrain: Terrain,
  side: "attacker" | "defender",
): BattleDie[] {
  const capacity: Record<CombatUnitType, number> = {
    INFANTRY: enemy.INFANTRY,
    CAVALRY: enemy.CAVALRY,
    ARCHERS: enemy.ARCHERS,
  };

  for (const die of dice) {
    let best: CombatUnitType | null = null;
    let bestThreshold = 99;
    for (const target of COMBAT_UNIT_TYPES) {
      if (capacity[target] <= 0) continue;
      const threshold = hitThreshold(die.unitType, target, terrain, side);
      if (threshold < bestThreshold) {
        bestThreshold = threshold;
        best = target;
      }
    }
    if (!best) {
      // Nadmiar kosci: nadal je przypisz (trafienie przepadnie), zeby raport byl kompletny.
      for (const target of COMBAT_UNIT_TYPES) {
        const threshold = hitThreshold(die.unitType, target, terrain, side);
        if (threshold < bestThreshold) {
          bestThreshold = threshold;
          best = target;
        }
      }
    } else {
      capacity[best] -= 1;
    }
    die.target = best;
  }
  return dice;
}

export function dieHits(die: BattleDie, terrain: Terrain, side: "attacker" | "defender"): boolean {
  if (!die.target) return false;
  return die.value >= hitThreshold(die.unitType, die.target, terrain, side);
}

/**
 * Rozliczenie jednej strony: jednoczesne trafienia, przydzial strat,
 * trafienia ponad liczbe jednostek przepadaja, Dowodca ginie jako cel
 * wyłacznie gdy nie zostalo zadnej jednostki bojowej (pkt 5.5.5).
 */
export function evaluateSide(
  dice: BattleDie[],
  unitsBefore: Units,
  terrain: Terrain,
  side: "attacker" | "defender",
  rerollsUsed: number,
): SideResult {
  const hitsByTarget: Record<CombatUnitType, number> = { INFANTRY: 0, CAVALRY: 0, ARCHERS: 0 };
  let hits = 0;
  for (const die of dice) {
    if (!die.target) continue;
    if (dieHits(die, terrain, side)) {
      hits += 1;
      hitsByTarget[die.target] += 1;
    }
  }

  const unitsAfter = cloneUnits(unitsBefore);
  const casualties: Partial<Record<UnitType, number>> = {};
  let applied = 0;
  for (const target of COMBAT_UNIT_TYPES) {
    const killed = Math.min(hitsByTarget[target], unitsAfter[target]);
    unitsAfter[target] -= killed;
    if (killed > 0) casualties[target] = killed;
    applied += killed;
  }

  const remaining = unitsAfter.INFANTRY + unitsAfter.CAVALRY + unitsAfter.ARCHERS;
  if (remaining === 0 && hits > applied) {
    const commanderDeaths = Math.min(hits - applied, unitsAfter.COMMANDER);
    if (commanderDeaths > 0) {
      unitsAfter.COMMANDER -= commanderDeaths;
      casualties.COMMANDER = commanderDeaths;
      applied += commanderDeaths;
    }
  }

  return {
    label: "",
    unitsBefore: cloneUnits(unitsBefore),
    unitsAfter,
    dice,
    diceCount: dice.length,
    extraUnitsWithoutDice: Math.max(
      0,
      COMBAT_UNIT_TYPES.reduce((sum, t) => sum + unitsBefore[t], 0) - GAME_CONFIG.maxBattleDice,
    ),
    rerollsAvailable: 0,
    rerollsUsed,
    hits,
    lostHits: hits - applied,
    casualties,
  };
}

/**
 * Pelne rozstrzygniecie jednej rundy walki (oba boki jednoczasnie).
 * `resolveAuto` uzywa optymalnego przydzialu — sciezka bota i trybu AUTO.
 */
export function resolveBattle(
  attacker: SideSetup,
  defender: SideSetup,
  config: BattleConfig,
  seed: number,
): BattleResult {
  const rng = createRng(seed);
  const attackerDice = rollArmyDice(rng, attacker.units);
  const defenderDice = rollArmyDice(rng, defender.units);
  return resolveBattleWithDice(attacker, defender, config, attackerDice, defenderDice);
}

export function resolveBattleWithDice(
  attacker: SideSetup,
  defender: SideSetup,
  config: BattleConfig,
  attackerDice: BattleDie[],
  defenderDice: BattleDie[],
): BattleResult {
  assignDiceOptimally(attackerDice, defender.units, config.terrain, "attacker");
  assignDiceOptimally(defenderDice, attacker.units, config.terrain, "defender");

  const attackerResult = evaluateSide(attackerDice, attacker.units, config.terrain, "attacker", 0);
  const defenderResult = evaluateSide(defenderDice, defender.units, config.terrain, "defender", 0);

  attackerResult.label = attacker.label;
  defenderResult.label = defender.label;
  attackerResult.rerollsAvailable = rerollsAvailable(attacker.units, config, "attacker");
  defenderResult.rerollsAvailable = rerollsAvailable(defender.units, config, "defender");

  return {
    attacker: attackerResult,
    defender: defenderResult,
    outcome: decideOutcome(attackerResult, defenderResult),
    attackerThresholdShift: TERRAIN_MOD[config.terrain].attackerThresholdShift,
  };
}

/** pkt 5.5.6 — wiecej zywych jednostek wygrywa, remis dla obroncy. */
export function decideOutcome(attacker: SideResult, defender: SideResult): BattleOutcome {
  const a = survivorScore(attacker.unitsAfter);
  const d = survivorScore(defender.unitsAfter);
  if (a === d) {
    return {
      winner: "defender",
      reason: "REMIS — rowne zywych jednostek, przewaga obroncy",
      attackerSurvivors: a,
      defenderSurvivors: d,
    };
  }
  return a > d
    ? {
        winner: "attacker",
        reason: "WIELEJ ZYWYCH JEDNOSTEK u atakujacego",
        attackerSurvivors: a,
        defenderSurvivors: d,
      }
    : {
        winner: "defender",
        reason: "WIELEJ ZYWYCH JEDNOSTEK u obroncy",
        attackerSurvivors: a,
        defenderSurvivors: d,
      };
}

/**
 * Wspolny `battleEstimator` (pkt 5.9): Monte Carlo na automatycznym
 * przydziale. Tego samego modulu uzywa bot "Trudny" i UI (podglad szans
 * przy planowaniu ataku).
 */
export function estimateWinChance(
  attacker: SideSetup,
  defender: SideSetup,
  config: BattleConfig,
  seed: number,
  samples = 400,
): { attackerWin: number; defenderWin: number; draw: number } {
  let attackerWin = 0;
  let draw = 0;
  for (let i = 0; i < samples; i += 1) {
    const result = resolveBattle(attacker, defender, config, (seed + i * 7919) >>> 0);
    if (result.outcome.winner === "attacker") attackerWin += 1;
    else if (result.outcome.winner === "draw") draw += 1;
  }
  return {
    attackerWin: attackerWin / samples,
    defenderWin: (samples - attackerWin - draw) / samples,
    draw: draw / samples,
  };
}
