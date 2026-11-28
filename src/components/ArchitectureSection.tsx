import { ENGINE_MODULES } from "@/data/report";
import { CodeBlock, Panel, SectionHeading, Tag } from "@/components/ui";

const TURN_FLOW = [
  { step: "1", name: "Ekonomia i rekrutacja", body: "Przychody → DEVELOP_PROVINCE → RECRUIT_UNITS" },
  { step: "2", name: "Ruchy", body: "Jednoczesne MOVE/ATTACK, starcia graniczne, scalanie armii" },
  { step: "3", name: "Bitwy", body: "Starcia graniczne, potem prowincje sporne, wielostronne wg inicjatywy" },
  { step: "4", name: "Utrzymanie i zwycięstwo", body: "Koszyt → właściciele → eliminacje → zwycięstwo → nowa tura" },
];

const STATE_MACHINE = `PLANNING ──(wszyscy zatwierdzili)──► RESOLVING[step 1..4]
RESOLVING step 3 ──(bitwa wymaga decyzji)──► AWAITING_BATTLE_DECISION
AWAITING_BATTLE_DECISION ──(BATTLE_DECISION)──► RESOLVING step 3
RESOLVING step 4 ──(zwycięzca)──► GAME_OVER
RESOLVING step 4 ──(brak zwycięzcy)──► PLANNING (tura + 1)`;

export function ArchitectureSection() {
  const clientModules = ENGINE_MODULES.filter((m) => m.client);

  return (
    <section id="architektura" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <SectionHeading
        kicker="02 · architektura"
        title="Cała gra żyje w przeglądarce — serwera nie ma w planie"
        description="Silnik to czyste funkcje na serializowalnych strukturach JSON, bez DOM i bez sieci. To jednocześnie najlepsza wiadomość dla hostingu: bundle statyczny zawiera kompletny przepływ rozgrywki, a ta sama warstwa logiki działa w testach w Node."
      />

      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <Panel>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-lg">Moduły silnika (Etap 0)</h3>
            <Tag tone="moss">{clientModules.length} × po stronie klienta</Tag>
          </div>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="font-mono text-[11px] tracking-widest text-zinc-500 uppercase">
                <th className="pb-2">Moduł</th>
                <th className="pb-2">Odpowiedzialność</th>
              </tr>
            </thead>
            <tbody>
              {ENGINE_MODULES.map((module) => (
                <tr key={module.name} className="border-t border-ash-700/60 align-top">
                  <td
                    className={
                      module.client
                        ? "py-2 pr-3 font-mono text-xs text-ember-300"
                        : "py-2 pr-3 font-mono text-xs text-blood-400"
                    }
                  >
                    {module.name}
                  </td>
                  <td className="py-2 text-xs text-zinc-400">{module.responsibility}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>

        <div className="space-y-4">
          <Panel>
            <h3 className="text-lg">Maszyna stanów tury</h3>
            <p className="mt-1 text-xs text-zinc-500">
              advance(state, input?) nie mutuje wejścia i jest deterministyczne dla danego seeda —
              dlatego UI (Etap 1–3) i symulacje headless używają dokładnie tej samej ścieżki.
            </p>
            <div className="mt-3 rounded-lg border border-ash-700 bg-ash-950/70 p-3">
              <ol className="space-y-2">
                {TURN_FLOW.map((item) => (
                  <li key={item.step} className="flex gap-3 text-sm">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-ember-500/40 bg-ember-500/10 font-mono text-xs text-ember-300">
                      {item.step}
                    </span>
                    <span>
                      <span className="text-zinc-200">{item.name}</span>
                      <span className="block text-xs text-zinc-500">{item.body}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="mt-3">
              <CodeBlock code={STATE_MACHINE} language="maszyna stanów" filename="turnResolver.ts" />
            </div>
          </Panel>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Panel className="p-4">
          <h4 className="text-base">Koperta zapisu</h4>
          <p className="mt-1.5 text-xs text-zinc-400">
            <span className="font-mono text-ember-300">{`{ schemaVersion, savedAt, gameState }`}</span>{" "}
            od samego Etapu 0 — bez migracji w trakcie projektu. Klucze:{" "}
            <span className="font-mono">strategy_v1_autosave</span>,{" "}
            <span className="font-mono">strategy_v1_slots</span>,{" "}
            <span className="font-mono">strategy_v1_last_setup</span>.
          </p>
        </Panel>
        <Panel className="p-4">
          <h4 className="text-base">UI bez logiki zasad</h4>
          <p className="mt-1.5 text-xs text-zinc-400">
            UI odczytuje GameState, wysyła akcje do advance/walidatora i renderuje wynik. Nazwy
            renderowane przez textContent, nigdy innerHTML — wymóg bezpieczeństwa importu .json.
          </p>
        </Panel>
        <Panel className="p-4">
          <h4 className="text-base">Dwa strumienie PRNG</h4>
          <p className="mt-1.5 text-xs text-zinc-400">
            <span className="font-mono text-ember-300">rngState</span> dla gry i{" "}
            <span className="font-mono text-ember-300">aiRngState</span> dla szumu botów. Boty planują z{" "}
            <span className="font-mono">planningSnapshot</span>, więc kolejność planowania nie daje
            przewagi informacyjnej.
          </p>
        </Panel>
      </div>
    </section>
  );
}
