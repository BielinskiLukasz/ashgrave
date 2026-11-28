import { useCallback, useState } from "react";
import {
  FACE_HINT,
  FACE_LABEL,
  ORDERS_FOR_FACE,
  canExchange,
  orderDicePool,
  rollOrderDice,
  upkeepFor,
  type OrderDie,
  type OrderFace,
} from "@/engine/orders";
import { GAME_CONFIG } from "@/engine/combat";
import { hashSeed } from "@/engine/rng";
import { Panel, Tag } from "@/components/ui";
import { cn } from "@/utils/cn";

const FACES: OrderFace[] = ["MANEUVER", "RECRUIT", "ECONOMY", "COMMAND", "JOKER"];

const FACE_TONE: Record<OrderFace, string> = {
  MANEUVER: "border-frost-400/50 bg-frost-400/10 text-frost-400",
  RECRUIT: "border-moss-400/50 bg-moss-400/10 text-moss-400",
  ECONOMY: "border-ember-500/50 bg-ember-500/10 text-ember-300",
  COMMAND: "border-blood-400/50 bg-blood-400/10 text-blood-400",
  JOKER: "border-ash-500 bg-ash-700/60 text-ember-200",
};

const SAMPLE_ARMY = { INFANTRY: 6, CAVALRY: 2, ARCHERS: 3, COMMANDER: 1 };

export function OrderDiceDemo() {
  const [keyProvinces, setKeyProvinces] = useState(2);
  const [seedText, setSeedText] = useState("tura-2");
  const [dice, setDice] = useState<OrderDie[]>(() => rollOrderDice(hashSeed("tura-2"), orderDicePool(2)));
  const [exchangesUsed, setExchangesUsed] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [log, setLog] = useState<string[]>([
    "Pula rzucana na początku tury — tylko aktywne frakcje.",
  ]);

  const poolSize = orderDicePool(keyProvinces);
  const bonus = Math.floor(Math.max(0, keyProvinces - 1) / 2);
  const exchangePossible = canExchange(dice, exchangesUsed);

  const reroll = useCallback(
    (nextKey: number, nextSeed: string) => {
      setDice(rollOrderDice(hashSeed(nextSeed), orderDicePool(nextKey)));
      setSelected([]);
      setExchangesUsed(0);
      setLog(["Pula rzucana na początku tury — tylko aktywne frakcje."]);
    },
    [],
  );

  const toggleSelect = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(-2)));
  };

  const exchange = (face: OrderFace) => {
    if (selected.length !== 2 || !exchangePossible) return;
    const newId = `die_exchange_${exchangesUsed + 1}`;
    setDice((prev) => [
      ...prev.map((d) => (selected.includes(d.id) ? { ...d, used: true } : d)),
      { id: newId, face, used: false, fromExchange: true },
    ]);
    setExchangesUsed((n) => n + 1);
    setSelected([]);
    setLog((prev) => [
      `Wymiana 2:1 → ${FACE_LABEL[face]} (kość ${newId} ma flagę fromExchange — nie może być wymieniona ponownie).`,
      ...prev,
    ]);
  };

  const undo = () => {
    // Stos cofania: usuwamy ostatnią kość z wymiany i przywracamy zużyte kości.
    setDice((prev) => {
      const exchangeDice = prev.filter((d) => d.fromExchange);
      if (exchangeDice.length === 0) return prev;
      const last = exchangeDice[exchangeDice.length - 1];
      return prev
        .filter((d) => d.id !== last.id)
        .map((d) => (d.used && !d.fromExchange ? { ...d, used: false } : d));
    });
    setExchangesUsed((n) => Math.max(0, n - 1));
    setLog((prev) => ["Cofnięto wymianę — kości wracają do puli (kość z wymiany nie rozbija się na 2).", ...prev]);
  };

  const unused = dice.filter((d) => !d.used).length;
  const upkeep = upkeepFor(SAMPLE_ARMY);

  return (
    <div className="space-y-4">
      <Panel className="space-y-5">
        <div className="grid gap-5 md:grid-cols-[1.1fr_1fr]">
          <div>
            <label className="mb-2 block font-mono text-[11px] tracking-widest text-zinc-500 uppercase" htmlFor="keys">
              Kontrolowane prowincje kluczowe (K): <span className="text-ember-300">{keyProvinces}</span>
            </label>
            <input
              id="keys"
              type="range"
              min={0}
              max={6}
              value={keyProvinces}
              onChange={(e) => {
                const next = Number(e.target.value);
                setKeyProvinces(next);
                reroll(next, seedText);
              }}
              className="w-full accent-ember-500"
            />
            <p className="mt-3 font-mono text-xs text-zinc-400">
              liczba_kości = min( {GAME_CONFIG.baseOrderDice} + floor( max(0, {keyProvinces} − 1) / 2 ), {GAME_CONFIG.maxOrderDice} )
            </p>
            <p className="mt-2 text-sm text-zinc-300">
              Bonus od kluczowych: <span className="text-ember-300">+{bonus}</span> → pula{" "}
              <span className="font-display text-2xl text-ember-200">{poolSize}</span> kości
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Niski sufit ({GAME_CONFIG.maxOrderDice}) ogranicza kulę śnieżną lidera — decyzja z Decision Log.
            </p>
          </div>

          <div className="space-y-2">
            <label className="block font-mono text-[11px] tracking-widest text-zinc-500 uppercase" htmlFor="seed2">
              Seed tury
            </label>
            <div className="flex gap-2">
              <input
                id="seed2"
                value={seedText}
                onChange={(e) => setSeedText(e.target.value)}
                className="min-w-0 flex-1 rounded-md border border-ash-600 bg-ash-850 px-3 py-1.5 font-mono text-sm text-zinc-200"
              />
              <button
                type="button"
                onClick={() => reroll(keyProvinces, seedText)}
                className="rounded-md border border-ember-500/50 bg-ember-500/10 px-3 py-1.5 text-xs font-semibold text-ember-200 transition-colors hover:bg-ember-500/20"
              >
                Rzuć pulę
              </button>
            </div>
            <div className="mt-3 rounded-lg border border-ash-700 bg-ash-850/60 p-3">
              <p className="font-mono text-[11px] tracking-widest text-zinc-500 uppercase">Utrzymanie armii przykładowej</p>
              <p className="mt-1 text-sm text-zinc-300">
                6 PIE · 2 KAW · 3 STR · 1 DOW →{" "}
                <span className="text-ember-300">
                  {upkeep.gold} złota + {upkeep.supplies} zasobów
                </span>{" "}
                na turę (zaokrąglone w górę)
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Deficyt = silnik usuwa po jednej jednostce najliczniejszego typu; Dowódca ginie ostatni.
              </p>
            </div>
          </div>
        </div>
      </Panel>

      <Panel>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h4 className="font-display text-lg text-zinc-100">Tacka kości rozkazów</h4>
          <div className="flex items-center gap-2">
            <Tag tone={unused > 0 ? "moss" : "neutral"}>Niewykorzystane: {unused}</Tag>
            <Tag tone={exchangesUsed >= GAME_CONFIG.maxExchangesPerTurn ? "blood" : "ember"}>
              Wymiany: {exchangesUsed}/{GAME_CONFIG.maxExchangesPerTurn}
            </Tag>
          </div>
        </div>

        <ul className="flex flex-wrap gap-3">
          {dice.map((die) => {
            const isSelected = selected.includes(die.id);
            return (
              <li key={die.id}>
                <button
                  type="button"
                  disabled={die.used || die.fromExchange}
                  onClick={() => toggleSelect(die.id)}
                  aria-pressed={isSelected}
                  className={cn(
                    "flex h-20 w-20 flex-col items-center justify-center rounded-xl border transition-all",
                    FACE_TONE[die.face],
                    die.used && "opacity-30 line-through",
                    isSelected && "ring-2 ring-ember-400 ring-offset-2 ring-offset-ash-900",
                    !die.used && !die.fromExchange && "hover:scale-105",
                  )}
                >
                  <span className="text-[10px] tracking-wide uppercase opacity-70">
                    {die.fromExchange ? "2:1" : "k6"}
                  </span>
                  <span className="mt-0.5 text-center text-[11px] leading-tight font-semibold">
                    {FACE_LABEL[die.face]}
                  </span>
                  <span className="mt-1 px-1 text-center text-[9px] leading-tight opacity-70">
                    {ORDERS_FOR_FACE[die.face].join(" / ")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-5 border-t border-ash-700/70 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-zinc-400">Wymiana 2:1 — wybrane kości:</span>
            <span className="font-mono text-sm text-ember-300">{selected.length}/2</span>
            {selected.length === 2 && exchangePossible ? (
              <span className="text-sm text-zinc-500">wybierz ściankę:</span>
            ) : null}
            <button
              type="button"
              onClick={undo}
              disabled={!dice.some((d) => d.fromExchange)}
              className="ml-auto rounded-md border border-ash-600 px-2.5 py-1.5 text-xs text-zinc-300 transition-colors enabled:hover:border-ember-500/60 enabled:hover:text-ember-300 disabled:opacity-40"
            >
              Cofnij wymianę
            </button>
          </div>

          <div className="mt-2 flex flex-wrap gap-2">
            {FACES.map((face) => (
              <button
                key={face}
                type="button"
                disabled={selected.length !== 2 || !exchangePossible}
                onClick={() => exchange(face)}
                title={FACE_HINT[face]}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors",
                  FACE_TONE[face],
                  "disabled:opacity-40",
                )}
              >
                {FACE_LABEL[face]}
              </button>
            ))}
          </div>
          {!exchangePossible ? (
            <p className="mt-2 text-xs text-blood-400">
              {exchangesUsed >= GAME_CONFIG.maxExchangesPerTurn
                ? `Limit ${GAME_CONFIG.maxExchangesPerTurn} wymiany na turę wyczerpany.`
                : "Potrzebne 2 niewykorzystane kości, które nie powstały z wymiany."}
            </p>
          ) : null}
        </div>
      </Panel>

      <Panel>
        <h4 className="mb-2 font-display text-base text-zinc-100">Dziennik zdarzeń</h4>
        <ul className="space-y-1 font-mono text-xs text-zinc-400">
          {log.slice(0, 6).map((entry, i) => (
            <li key={`${entry}-${i}`} className="border-l border-ash-600 pl-2">
              {entry}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
