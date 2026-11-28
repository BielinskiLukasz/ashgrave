import { useState } from "react";
import { TERRAIN_ICON, TERRAIN_LABEL, UNIT_SHORT } from "@/engine/combat";
import {
  DEMO_FACTIONS,
  DEMO_PROVINCES,
  MAP_VARIANTS,
  MAP_VIEW_BOX,
  TERRAIN_FILL,
  type DemoProvince,
} from "@/data/mapDemo";
import { Panel, Tag } from "@/components/ui";
import { cn } from "@/utils/cn";

const TERRAIN_LEGEND: { terrain: keyof typeof TERRAIN_FILL; label: string }[] = [
  { terrain: "PLAINS", label: "Równe" },
  { terrain: "FOREST", label: "Las" },
  { terrain: "MOUNTAINS", label: "Góry" },
  { terrain: "SWAMP", label: "Bagna" },
  { terrain: "FORTRESS", label: "Twierdza" },
];

export function MapDemo() {
  const [variantIndex, setVariantIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string>("prov_08");
  const variant = MAP_VARIANTS[variantIndex];
  const activeKeys = new Set(variant.activeKeyProvinceIds);
  const selected = DEMO_PROVINCES.find((p) => p.id === selectedId) as DemoProvince;

  return (
    <div className="space-y-4">
      <Panel className="flex flex-wrap items-center gap-4">
        <div className="flex gap-1.5">
          {MAP_VARIANTS.map((v, i) => (
            <button
              key={v.players}
              type="button"
              onClick={() => setVariantIndex(i)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs transition-colors",
                i === variantIndex
                  ? "border-ember-500/60 bg-ember-500/15 text-ember-200"
                  : "border-ash-600 bg-ash-850 text-zinc-400 hover:border-ash-500",
              )}
            >
              Wariant {v.players} graczy
            </button>
          ))}
        </div>
        <p className="text-xs text-zinc-500">
          Aktywne kluczowe: <span className="text-ember-300">{variant.defaultN}</span> · próg zwycięstwa{" "}
          <span className="text-ember-300">k = {variant.defaultK}</span> · start:{" "}
          {variant.startingProvinces} prowincje na frakcję
        </p>
        <p className="ml-auto text-xs text-zinc-600">
          Prowincje poza listą aktywnych traktowane jak zwykłe (flaga isKeyProvince w danych mapy).
        </p>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Panel className="p-3">
          <svg
            viewBox={`0 0 ${MAP_VIEW_BOX.width} ${MAP_VIEW_BOX.height}`}
            className="h-auto w-full"
            role="group"
            aria-label="Schemat mapy 18 prowincji"
          >
            <defs>
              <radialGradient id="mapGlow" cx="50%" cy="40%" r="70%">
                <stop offset="0%" stopColor="#1a1f26" />
                <stop offset="100%" stopColor="#0b0d10" />
              </radialGradient>
            </defs>
            <rect width={MAP_VIEW_BOX.width} height={MAP_VIEW_BOX.height} fill="url(#mapGlow)" rx={12} />

            <g id="layer-edges" stroke="#2f3742" strokeWidth={2}>
              {DEMO_PROVINCES.flatMap((province) =>
                province.neighbors
                  .filter((neighborId) => neighborId > province.id)
                  .map((neighborId) => {
                    const target = DEMO_PROVINCES.find((p) => p.id === neighborId);
                    if (!target) return null;
                    const isFrontier =
                      province.demoOwner &&
                      target.demoOwner &&
                      province.demoOwner !== target.demoOwner;
                    return (
                      <line
                        key={`${province.id}-${neighborId}`}
                        x1={province.position.x}
                        y1={province.position.y}
                        x2={target.position.x}
                        y2={target.position.y}
                        stroke={isFrontier ? "#8a4a3f" : "#2f3742"}
                        strokeDasharray={isFrontier ? "6 4" : undefined}
                      />
                    );
                  }),
              )}
            </g>

            <g id="layer-provinces">
              {DEMO_PROVINCES.map((province) => {
                const owner = province.demoOwner ? DEMO_FACTIONS[province.demoOwner] : null;
                const isKey = activeKeys.has(province.id);
                const isSelected = province.id === selectedId;
                return (
                  <g
                    key={province.id}
                    transform={`translate(${province.position.x} ${province.position.y})`}
                    tabIndex={0}
                    role="button"
                    aria-label={`${province.name}, ${TERRAIN_LABEL[province.terrain]}${isKey ? ", prowincja kluczowa" : ""}`}
                    onClick={() => setSelectedId(province.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedId(province.id);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      r={isSelected ? 36 : 32}
                      fill={TERRAIN_FILL[province.terrain]}
                      stroke={owner ? owner.color : "#4b545f"}
                      strokeWidth={isSelected ? 4 : 2.5}
                    />
                    <text y={5} textAnchor="middle" fontSize={22}>
                      {TERRAIN_ICON[province.terrain]}
                    </text>
                    {isKey ? (
                      <g transform="translate(22, -22)">
                        <circle r={11} fill="#1a1206" stroke="#e07b32" strokeWidth={1.5} />
                        <text y={4} textAnchor="middle" fontSize={12} fill="#ffc98a">
                          ★
                        </text>
                      </g>
                    ) : null}
                    {owner ? (
                      <text
                        y={-20}
                        textAnchor="middle"
                        fontSize={13}
                        fill={owner.color}
                        stroke="#0b0d10"
                        strokeWidth={0.6}
                      >
                        {owner.emblem}
                      </text>
                    ) : null}
                    <text
                      y={48}
                      textAnchor="middle"
                      fontSize={13}
                      fill="#c9cdd4"
                      stroke="#0b0d10"
                      strokeWidth={0.7}
                      paintOrder="stroke"
                    >
                      {province.name}
                    </text>
                    {province.demoArmy ? (
                      <g transform="translate(26, 22)">
                        <rect x={-13} y={-9} width={26} height={18} rx={5} fill="#0b0d10" stroke="#4b545f" />
                        <text y={5} textAnchor="middle" fontSize={11} fill="#ffe6c7">
                          {province.demoArmy.INFANTRY +
                            province.demoArmy.CAVALRY +
                            province.demoArmy.ARCHERS +
                            province.demoArmy.COMMANDER}
                        </text>
                      </g>
                    ) : null}
                  </g>
                );
              })}
            </g>
          </svg>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <h4 className="font-display text-lg text-zinc-100">Inspektor prowincji</h4>
            <p className="mt-1 text-xs text-zinc-500">
              Kliknij prowincję na mapie (lub nawiguj Tab + Enter) — ten sam panel służy w grze do
              podglądu produkcji, rozwoju i armii.
            </p>
            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between gap-3 border-b border-ash-700/60 py-1">
                <dt className="text-zinc-500">Nazwa</dt>
                <dd className="text-zinc-100">{selected.name}</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-ash-700/60 py-1">
                <dt className="text-zinc-500">Teren</dt>
                <dd className="text-zinc-100">
                  {TERRAIN_ICON[selected.terrain]} {TERRAIN_LABEL[selected.terrain]}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-ash-700/60 py-1">
                <dt className="text-zinc-500">Kluczowa</dt>
                <dd>
                  {activeKeys.has(selected.id) ? (
                    <Tag tone="ember">tak (wariant {variant.players})</Tag>
                  ) : (
                    <span className="text-zinc-500">nie</span>
                  )}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-ash-700/60 py-1">
                <dt className="text-zinc-500">Właściciel</dt>
                <dd className="text-zinc-100">
                  {selected.demoOwner ? DEMO_FACTIONS[selected.demoOwner].name : "neutralna"}
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-ash-700/60 py-1">
                <dt className="text-zinc-500">Produkcja</dt>
                <dd className="font-mono text-xs text-zinc-300">
                  {selected.production.gold} ZŁ · {selected.production.people} LUD ·{" "}
                  {selected.production.supplies} ZAS
                </dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-ash-700/60 py-1">
                <dt className="text-zinc-500">Rozwój</dt>
                <dd className="text-zinc-100">poziom {selected.developmentLevel} / 3</dd>
              </div>
              <div className="flex justify-between gap-3 border-b border-ash-700/60 py-1">
                <dt className="text-zinc-500">Sąsiedzi</dt>
                <dd className="text-right text-xs text-zinc-400">
                  {selected.neighbors.length} prowincji
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-1">
                <dt className="text-zinc-500">Armia</dt>
                <dd className="font-mono text-xs text-zinc-300">
                  {selected.demoArmy
                    ? (Object.entries(selected.demoArmy) as [keyof typeof selected.demoArmy, number][])
                        .filter(([, v]) => v > 0)
                        .map(([k, v]) => `${UNIT_SHORT[k]} ${v}`)
                        .join(" · ")
                    : "brak"}
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel>
            <h4 className="mb-2 font-display text-base text-zinc-100">Legenda</h4>
            <ul className="space-y-1.5 text-xs text-zinc-400">
              {TERRAIN_LEGEND.map((item) => (
                <li key={item.terrain} className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-block h-3.5 w-3.5 rounded-full border border-ash-500"
                    style={{ background: TERRAIN_FILL[item.terrain] }}
                  />
                  {TERRAIN_ICON[item.terrain]} {item.label}
                </li>
              ))}
              <li className="flex items-center gap-2 pt-1">
                <span aria-hidden="true" className="text-ember-400">
                  ★
                </span>
                prowincja kluczowa (aktywna w wariancie)
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="text-blood-400">
                  ──
                </span>
                granica frakcji (przerywana = zagrożona)
              </li>
            </ul>
          </Panel>
        </div>
      </div>

      <p className="text-xs text-zinc-600">
        To schemat warstw mapy z Etapu 1 (edges / provinces / armies / overlays) z danymi z Etapu 0.
        W grze dochodzą strzałki zaplanowanych ruchów (ciągła = MOVE, przerywana z grotem = ATTACK) i
        podświetlenie legalnych celów.
      </p>
    </div>
  );
}
