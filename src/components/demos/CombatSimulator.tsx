import { useCallback, useMemo, useState } from "react";
import {
  COMBAT_UNIT_TYPES,
  GAME_CONFIG,
  TERRAIN_ICON,
  TERRAIN_LABEL,
  TERRAIN_MOD,
  UNIT_ICON,
  UNIT_LABEL,
  UNIT_SHORT,
  assignDiceOptimally,
  countUnits,
  decideOutcome,
  dieHits,
  evaluateSide,
  estimateWinChance,
  hitThreshold,
  rerollsAvailable,
  rollArmyDice,
  type BattleDie,
  type CombatUnitType,
  type Terrain,
  type UnitType,
  type Units,
} from "@/engine/combat";
import { createRng, hashSeed, rollDie } from "@/engine/rng";
import { Panel, Tag } from "@/components/ui";
import { cn } from "@/utils/cn";

const TERRAINS: Terrain[] = ["PLAINS", "FOREST", "MOUNTAINS", "SWAMP", "FORTRESS"];
const ALL_UNIT_TYPES: UnitType[] = ["INFANTRY", "CAVALRY", "ARCHERS", "COMMANDER"];

const DEFAULT_ATTACKER: Units = { INFANTRY: 4, CAVALRY: 1, ARCHERS: 3, COMMANDER: 1 };
const DEFAULT_DEFENDER: Units = { INFANTRY: 3, CAVALRY: 2, ARCHERS: 2, COMMANDER: 1 };

type Side = "attacker" | "defender";

function UnitStepper({
  label,
  value,
  onChange,
  max = 12,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
  max?: number;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-1">
      <span className="text-sm text-zinc-400">
        <span aria-hidden="true" className="mr-1.5">
          {UNIT_ICON[label as keyof typeof UNIT_ICON]}
        </span>
        {UNIT_LABEL[label as keyof typeof UNIT_LABEL]}
      </span>
      <span className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label={`Odejmij ${UNIT_LABEL[label as keyof typeof UNIT_LABEL]}`}
          onClick={() => onChange(Math.max(0, value - 1))}
          className="h-7 w-7 rounded-md border border-ash-600 bg-ash-800 text-zinc-300 transition-colors hover:border-ember-500/60 hover:text-ember-300"
        >
          −
        </button>
        <output className="w-6 text-center font-mono text-sm text-zinc-100">{value}</output>
        <button
          type="button"
          aria-label={`Dodaj ${UNIT_LABEL[label as keyof typeof UNIT_LABEL]}`}
          onClick={() => onChange(Math.min(max, value + 1))}
          className="h-7 w-7 rounded-md border border-ash-600 bg-ash-800 text-zinc-300 transition-colors hover:border-ember-500/60 hover:text-ember-300"
        >
          +
        </button>
      </span>
    </div>
  );
}

function DiceTray({
  side,
  dice,
  units,
  terrain,
  enemy,
  rerollsLeft,
  onCycleTarget,
  onReroll,
  accent,
}: {
  side: Side;
  dice: BattleDie[];
  units: Units;
  terrain: Terrain;
  enemy: Units;
  rerollsLeft: number;
  onCycleTarget: (index: number) => void;
  onReroll: (index: number) => void;
  accent: string;
}) {
  const pool = countUnits(units);
  return (
    <div className="panel flex-1 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="font-display text-lg" style={{ color: accent }}>
          {side === "attacker" ? "Atakujący" : "Obrońca"}
        </h4>
        <Tag tone={side === "attacker" ? "blood" : "frost"}>
          {dice.length} / {GAME_CONFIG.maxBattleDice} kości
        </Tag>
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {COMBAT_UNIT_TYPES.map((type) => (
          <span
            key={type}
            className="rounded-md border border-ash-700 bg-ash-850 px-2 py-1 font-mono text-[11px] text-zinc-400"
          >
            {UNIT_SHORT[type]} {units[type]}
          </span>
        ))}
        <span className="rounded-md border border-ash-700 bg-ash-850 px-2 py-1 font-mono text-[11px] text-zinc-400">
          DOW {units.COMMANDER}
        </span>
      </div>

      <p className="mb-2 text-[11px] text-zinc-500">
        {pool > GAME_CONFIG.maxBattleDice
          ? `${pool - GAME_CONFIG.maxBattleDice} jednostek bez kości — „mięso” na straty.`
          : "Każda jednostka bojowa = 1 kość k6. Dowódca nie rzuca."}
      </p>

      <ul className="flex flex-wrap gap-2">
        {dice.map((die) => {
          const hits = dieHits(die, terrain, side);
          const threshold = die.target ? hitThreshold(die.unitType, die.target, terrain, side) : null;
          return (
            <li key={die.index} className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={() => onCycleTarget(die.index)}
                title="Kliknij, aby zmienić kategorię celu"
                className={cn(
                  "flex h-16 w-14 flex-col items-center justify-center rounded-lg border font-mono transition-colors",
                  hits
                    ? "border-moss-400/60 bg-moss-400/15 text-moss-400"
                    : "border-blood-400/50 bg-blood-400/10 text-blood-400",
                )}
              >
                <span className="text-[10px] text-zinc-400">
                  {UNIT_SHORT[die.unitType]} {die.rerolled ? `↻${die.previousValue}` : ""}
                </span>
                <span className="text-xl leading-none font-bold">{die.value}</span>
                <span className="text-[10px]">
                  {die.target ? `${UNIT_SHORT[die.target]} ${threshold}+` : "—"}
                </span>
              </button>
              <button
                type="button"
                disabled={rerollsLeft <= 0 || hits}
                onClick={() => onReroll(die.index)}
                className={cn(
                  "rounded border px-1.5 py-0.5 text-[10px] transition-colors",
                  rerollsLeft > 0 && !hits
                    ? "border-ember-500/50 text-ember-300 hover:bg-ember-500/15"
                    : "border-ash-700 text-zinc-600",
                )}
              >
                {hits ? "trafione" : "przerzut"}
              </button>
            </li>
          );
        })}
      </ul>

      <p className="mt-3 text-[11px] text-zinc-500">
        {rerollsLeft > 0
          ? `Przerzuty Dowódcy do wykorzystania: ${rerollsLeft}`
          : "Brak dostępnych przerzutów (wymagany Dowódca, sufit 3)"}
      </p>
      <p className="mt-1 text-[11px] text-zinc-600">
        Cel wrogich jednostek: {COMBAT_UNIT_TYPES.filter((t) => enemy[t] > 0).map((t) => UNIT_SHORT[t]).join(", ") || "brak"}
      </p>
    </div>
  );
}

function ResultRow({ label, value, tone }: { label: string; value: string; tone?: "ember" | "moss" | "blood" }) {
  const color =
    tone === "ember" ? "text-ember-300" : tone === "moss" ? "text-moss-400" : tone === "blood" ? "text-blood-400" : "text-zinc-200";
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-ash-700/60 py-1.5 last:border-0">
      <span className="text-xs text-zinc-500">{label}</span>
      <span className={cn("font-mono text-sm", color)}>{value}</span>
    </div>
  );
}

export function CombatSimulator() {
  const [attackerUnits, setAttackerUnits] = useState<Units>(DEFAULT_ATTACKER);
  const [defenderUnits, setDefenderUnits] = useState<Units>(DEFAULT_DEFENDER);
  const [terrain, setTerrain] = useState<Terrain>("FOREST");
  const [command, setCommand] = useState(true);
  const [seedText, setSeedText] = useState("popioly-turn2");
  const [rollCount, setRollCount] = useState(0);
  const [manualAssignment, setManualAssignment] = useState(false);
  const [dice, setDice] = useState<{ attacker: BattleDie[]; defender: BattleDie[] }>(() => {
    const seed = hashSeed("popioly-turn2");
    const rng = createRng(seed);
    const attacker = rollArmyDice(rng, DEFAULT_ATTACKER);
    const defender = rollArmyDice(rng, DEFAULT_DEFENDER);
    assignDiceOptimally(attacker, DEFAULT_DEFENDER, "FOREST", "attacker");
    assignDiceOptimally(defender, DEFAULT_ATTACKER, "FOREST", "defender");
    return { attacker, defender };
  });
  const [rerollsUsed, setRerollsUsed] = useState<Record<Side, number>>({ attacker: 0, defender: 0 });

  const attackerRerolls = rerollsAvailable(attackerUnits, { terrain, attackerUsesCommandOrder: command }, "attacker");
  const defenderRerolls = rerollsAvailable(defenderUnits, { terrain, attackerUsesCommandOrder: command }, "defender");

  const roll = useCallback(
    (nextAttacker: Units, nextDefender: Units, nextTerrain: Terrain, nextSeed: string) => {
      const rng = createRng(hashSeed(nextSeed));
      const attacker = rollArmyDice(rng, nextAttacker);
      const defender = rollArmyDice(rng, nextDefender);
      assignDiceOptimally(attacker, nextDefender, nextTerrain, "attacker");
      assignDiceOptimally(defender, nextAttacker, nextTerrain, "defender");
      setDice({ attacker, defender });
      setRerollsUsed({ attacker: 0, defender: 0 });
      setManualAssignment(false);
    },
    [],
  );

  const updateUnits = (side: Side, units: Units) => {
    if (side === "attacker") setAttackerUnits(units);
    else setDefenderUnits(units);
    roll(units, defenderUnits, terrain, seedText);
    setRollCount((c) => c + 1);
  };

  const changeTerrain = (next: Terrain) => {
    setTerrain(next);
    if (!manualAssignment) {
      assignDiceOptimally(dice.attacker, defenderUnits, next, "attacker");
      assignDiceOptimally(dice.defender, attackerUnits, next, "defender");
      setDice({ attacker: [...dice.attacker], defender: [...dice.defender] });
    }
  };

  const attackerResult = useMemo(
    () => evaluateSide(dice.attacker, attackerUnits, terrain, "attacker", rerollsUsed.attacker),
    [dice.attacker, attackerUnits, terrain, rerollsUsed.attacker],
  );
  const defenderResult = useMemo(
    () => evaluateSide(dice.defender, defenderUnits, terrain, "defender", rerollsUsed.defender),
    [dice.defender, defenderUnits, terrain, rerollsUsed.defender],
  );
  const outcome = decideOutcome(attackerResult, defenderResult);

  const estimate = useMemo(
    () =>
      estimateWinChance(
        { label: "Atakujący", units: attackerUnits },
        { label: "Obrońca", units: defenderUnits },
        { terrain, attackerUsesCommandOrder: command },
        hashSeed(seedText),
        400,
      ),
    [attackerUnits, defenderUnits, terrain, command, seedText],
  );

  const cycleTarget = (side: Side, index: number) => {
    const enemy = side === "attacker" ? defenderUnits : attackerUnits;
    const available = COMBAT_UNIT_TYPES.filter((t) => enemy[t] > 0);
    const list: CombatUnitType[] = available.length > 0 ? available : [...COMBAT_UNIT_TYPES];
    setDice((prev) => {
      const source = side === "attacker" ? prev.attacker : prev.defender;
      const updated = source.map((die) => {
        if (die.index !== index) return die;
        const current = die.target ? list.indexOf(die.target) : -1;
        return { ...die, target: list[(current + 1) % list.length] };
      });
      return side === "attacker" ? { ...prev, attacker: updated } : { ...prev, defender: updated };
    });
    setManualAssignment(true);
  };

  const rerollDie = (side: Side, index: number) => {
    const rng = createRng(hashSeed(seedText) + rollCount * 131 + index * 17 + rerollsUsed[side] * 7);
    setDice((prev) => {
      const source = side === "attacker" ? prev.attacker : prev.defender;
      const updated = source.map((die) =>
        die.index === index ? { ...die, previousValue: die.value, value: rollDie(rng), rerolled: true } : die,
      );
      return side === "attacker" ? { ...prev, attacker: updated } : { ...prev, defender: updated };
    });
    setRerollsUsed((prev) => ({ ...prev, [side]: prev[side] + 1 }));
  };

  const autoReroll = (side: Side) => {
    const available = side === "attacker" ? attackerRerolls : defenderRerolls;
    const left = available - rerollsUsed[side];
    if (left <= 0) return;
    const misses = (side === "attacker" ? dice.attacker : dice.defender)
      .filter((die) => !dieHits(die, terrain, side))
      .sort((a, b) => {
        const ta = a.target ? hitThreshold(a.unitType, a.target, terrain, side) : 99;
        const tb = b.target ? hitThreshold(b.unitType, b.target, terrain, side) : 99;
        return ta - tb;
      })
      .slice(0, left);
    const rng = createRng(hashSeed(seedText) + 999 + rollCount * 31 + rerollsUsed[side]);
    setDice((prev) => {
      const source = side === "attacker" ? prev.attacker : prev.defender;
      const updated = source.map((die) => {
        const target = misses.find((m) => m.index === die.index);
        if (!target) return die;
        return { ...die, previousValue: die.value, value: rollDie(rng), rerolled: true };
      });
      return side === "attacker" ? { ...prev, attacker: updated } : { ...prev, defender: updated };
    });
    setRerollsUsed((prev) => ({ ...prev, [side]: prev[side] + misses.length }));
  };

  const terrainMod = TERRAIN_MOD[terrain];

  return (
    <div className="space-y-4">
      <Panel className="space-y-4">
        <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <div>
            <label className="mb-1 block font-mono text-[11px] tracking-widest text-zinc-500 uppercase">
              Teren prowincji
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TERRAINS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => changeTerrain(t)}
                  className={cn(
                    "rounded-md border px-2.5 py-1.5 text-xs transition-colors",
                    t === terrain
                      ? "border-ember-500/60 bg-ember-500/15 text-ember-200"
                      : "border-ash-600 bg-ash-850 text-zinc-400 hover:border-ash-500",
                  )}
                >
                  <span aria-hidden="true" className="mr-1">
                    {TERRAIN_ICON[t]}
                  </span>
                  {TERRAIN_LABEL[t]}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-zinc-500">
              Dodatek do progu atakujących: <span className="text-ember-300">+{terrainMod.attackerThresholdShift}</span>
              {terrainMod.cavalryHitsOnlyOnSix ? " · Kawaleria trafia tylko na 6" : null}
              {terrainMod.cavalryExtraShift ? " · Kawaleria +1 (efektywnie tylko 6)" : null}
              {" "}· Obrońca bez zmian.
            </p>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm text-zinc-400">
              <input
                type="checkbox"
                checked={command}
                onChange={(e) => setCommand(e.target.checked)}
                className="h-4 w-4 accent-ember-500"
              />
              Atak rozkazem <span className="font-mono text-ember-300">COMMAND</span> (+1 przerzut Dowódcy)
            </label>
            <label className="block font-mono text-[11px] tracking-widest text-zinc-500 uppercase" htmlFor="seed">
              Seed (powtarzalność)
            </label>
            <div className="flex gap-2">
              <input
                id="seed"
                value={seedText}
                onChange={(e) => setSeedText(e.target.value)}
                className="min-w-0 flex-1 rounded-md border border-ash-600 bg-ash-850 px-3 py-1.5 font-mono text-sm text-zinc-200"
              />
              <button
                type="button"
                onClick={() => {
                  setRollCount((c) => c + 1);
                  roll(attackerUnits, defenderUnits, terrain, seedText + rollCount);
                }}
                className="rounded-md border border-ember-500/50 bg-ember-500/10 px-3 py-1.5 text-xs font-semibold text-ember-200 transition-colors hover:bg-ember-500/20"
              >
                Rzuć kośćmi
              </button>
            </div>
          </div>

          <Panel className="p-3 md:w-56">
            <p className="font-mono text-[11px] tracking-widest text-zinc-500 uppercase">Estymator szans</p>
            <p className="mt-1 text-[11px] text-zinc-500">Monte Carlo 400 partii, auto-przydział</p>
            <div className="mt-2 flex h-3 overflow-hidden rounded-full border border-ash-700">
              <div className="bg-blood-400/80" style={{ width: `${estimate.attackerWin * 100}%` }} />
              <div className="bg-frost-400/70" style={{ width: `${estimate.defenderWin * 100}%` }} />
            </div>
            <p className="mt-2 font-mono text-xs text-zinc-300">
              Atak {Math.round(estimate.attackerWin * 100)}% · Obrona {Math.round(estimate.defenderWin * 100)}%
            </p>
          </Panel>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="space-y-1">
          <h4 className="mb-2 font-display text-lg text-blood-400">Armia atakująca</h4>
          {ALL_UNIT_TYPES.map((type) => (
            <UnitStepper
              key={type}
              label={type}
              value={attackerUnits[type]}
              onChange={(next) => updateUnits("attacker", { ...attackerUnits, [type]: next })}
            />
          ))}
        </Panel>
        <Panel className="space-y-1">
          <h4 className="mb-2 font-display text-lg text-frost-400">Garnizon obrońcy</h4>
          {ALL_UNIT_TYPES.map((type) => (
            <UnitStepper
              key={type}
              label={type}
              value={defenderUnits[type]}
              onChange={(next) => updateUnits("defender", { ...defenderUnits, [type]: next })}
            />
          ))}
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DiceTray
          side="attacker"
          dice={dice.attacker}
          units={attackerUnits}
          terrain={terrain}
          enemy={defenderUnits}
          rerollsLeft={attackerRerolls - rerollsUsed.attacker}
          onCycleTarget={(index) => cycleTarget("attacker", index)}
          onReroll={(index) => rerollDie("attacker", index)}
          accent="#e0705f"
        />
        <DiceTray
          side="defender"
          dice={dice.defender}
          units={defenderUnits}
          terrain={terrain}
          enemy={attackerUnits}
          rerollsLeft={defenderRerolls - rerollsUsed.defender}
          onCycleTarget={(index) => cycleTarget("defender", index)}
          onReroll={(index) => rerollDie("defender", index)}
          accent="#7fa8d6"
        />
      </div>

      <Panel>
        <div className="grid gap-5 md:grid-cols-[1fr_1fr_1.1fr]">
          <div>
            <h4 className="mb-2 font-display text-base text-zinc-200">Trafienia i straty</h4>
            <ResultRow label="Trafienia atakującego" value={`${attackerResult.hits}`} tone="ember" />
            <ResultRow label="Straty obrońcy" value={formatCasualties(defenderResult.casualties)} />
            <ResultRow label="Trafienia obroncy" value={`${defenderResult.hits}`} tone="ember" />
            <ResultRow label="Straty atakującego" value={formatCasualties(attackerResult.casualties)} />
            <ResultRow
              label="Trafienia ponad jednostki (przepadają)"
              value={`${attackerResult.lostHits} / ${defenderResult.lostHits}`}
            />
          </div>
          <div>
            <h4 className="mb-2 font-display text-base text-zinc-200">Żywe jednostki po rundzie</h4>
            <ResultRow label="Atakujący" value={`${attackerResult.unitsAfter.INFANTRY}/${attackerResult.unitsAfter.CAVALRY}/${attackerResult.unitsAfter.ARCHERS} + DOW ${attackerResult.unitsAfter.COMMANDER}`} />
            <ResultRow label="Obrońca" value={`${defenderResult.unitsAfter.INFANTRY}/${defenderResult.unitsAfter.CAVALRY}/${defenderResult.unitsAfter.ARCHERS} + DOW ${defenderResult.unitsAfter.COMMANDER}`} />
            <ResultRow label="Razem (Dowódca = 1)" value={`${outcome.attackerSurvivors} : ${outcome.defenderSurvivors}`} tone="ember" />
          </div>
          <div>
            <h4 className="mb-2 font-display text-base text-zinc-200">Wynik rundy</h4>
            <p
              className={cn(
                "font-display text-xl",
                outcome.winner === "attacker" ? "text-blood-400" : outcome.winner === "defender" ? "text-frost-400" : "text-zinc-300",
              )}
            >
              {outcome.winner === "attacker"
                ? "Wygrywa atakujący"
                : outcome.winner === "defender"
                  ? "Wygrywa obrońca"
                  : "Remis"}
            </p>
            <p className="mt-1 text-xs text-zinc-500">{outcome.reason}</p>
            <p className="mt-3 text-xs text-zinc-500">
              Zwycięzca atakujący zajmuje prowincję, przegrany obrońca cofa się do sąsiedniej własnej
              prowincji bez wrogiej armii (najbliższa kluczowa, potem najniższe id) albo ginie.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => autoReroll("attacker")}
                disabled={attackerRerolls - rerollsUsed.attacker <= 0}
                className="rounded-md border border-ash-600 px-2.5 py-1.5 text-xs text-zinc-300 transition-colors enabled:hover:border-ember-500/60 enabled:hover:text-ember-300 disabled:opacity-40"
              >
                Auto-przerzuty atakującego ({Math.max(0, attackerRerolls - rerollsUsed.attacker)})
              </button>
              <button
                type="button"
                onClick={() => autoReroll("defender")}
                disabled={defenderRerolls - rerollsUsed.defender <= 0}
                className="rounded-md border border-ash-600 px-2.5 py-1.5 text-xs text-zinc-300 transition-colors enabled:hover:border-ember-500/60 enabled:hover:text-ember-300 disabled:opacity-40"
              >
                Auto-przerzuty obrońcy ({Math.max(0, defenderRerolls - rerollsUsed.defender)})
              </button>
            </div>
          </div>
        </div>
      </Panel>

      <p className="text-xs text-zinc-600">
        Ten fragment reguł (pkt 5.1–5.6) jest już napisany w TypeScript i uruchamia się w Twojej
        przeglądarce — bez serwera. To dokładnie ta sama warstwa logiki, którą Etap 0 pakuje do
        silnika, a Etapy 1–3 prezentują w UI.
      </p>
    </div>
  );
}

function formatCasualties(casualties: Partial<Record<keyof Units, number>>): string {
  const entries = Object.entries(casualties).filter(([, v]) => (v ?? 0) > 0);
  if (entries.length === 0) return "brak";
  return entries.map(([k, v]) => `${UNIT_SHORT[k as keyof Units]} ${v}`).join(", ");
}
