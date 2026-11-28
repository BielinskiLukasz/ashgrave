import { useState } from "react";
import { CombatSimulator } from "@/components/demos/CombatSimulator";
import { OrderDiceDemo } from "@/components/demos/OrderDiceDemo";
import { MapDemo } from "@/components/demos/MapDemo";
import { Panel, SectionHeading, Tag } from "@/components/ui";
import { cn } from "@/utils/cn";

const TABS = [
  {
    id: "walka",
    label: "Walka (§5)",
    hint: "pula kości, matryca progów, teren, przerzuty",
  },
  {
    id: "rozkazy",
    label: "Kości rozkazów (§2)",
    hint: "wielkość puli i wymiana 2:1",
  },
  {
    id: "mapa",
    label: "Mapa SVG (Etap 1)",
    hint: "18 prowincji, tereny, kluczowe, warianty 3/4",
  },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function DemoSection() {
  const [active, setActive] = useState<TabId>("walka");

  return (
    <section id="demo" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <SectionHeading
        kicker="05 · dowód koncepcji"
        title="Żyre jest wykonalne — więc właśnie to zrobiłem"
        description="Nie musisz wierzyć mnie na słowo. Poniżej są trzy fragmenty gry napisane w TypeScript i działające w tej przeglądarce: pełna rundę walki z reguł v1.1, pulę kości rozkazów z wymianą 2:1 oraz schemat mapy SVG z wariantami. To dokładnie ta sama warstwa logiki, którą Etap 0 pakuje do silnika."
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActive(tab.id)}
            aria-current={active === tab.id ? "true" : undefined}
            className={cn(
              "rounded-lg border px-3.5 py-2 text-left text-xs transition-colors",
              active === tab.id
                ? "border-ember-500/60 bg-ember-500/15 text-ember-200"
                : "border-ash-600 bg-ash-850 text-zinc-400 hover:border-ash-500 hover:text-zinc-200",
            )}
          >
            <span className="block text-sm font-semibold">{tab.label}</span>
            <span className="block text-[11px] opacity-70">{tab.hint}</span>
          </button>
        ))}
        <Tag tone="moss" className="ml-auto">
          Działa offline · zero zapytań sieciowych
        </Tag>
      </div>

      {active === "walka" ? <CombatSimulator /> : null}
      {active === "rozkazy" ? <OrderDiceDemo /> : null}
      {active === "mapa" ? <MapDemo /> : null}

      <Panel className="mt-4 p-5">
        <h3 className="text-base">Co ten demo dowodzi</h3>
        <p className="mt-2 text-sm text-zinc-400">
          Te same moduły pokrywa zestaw testów: <span className="font-mono text-ember-300">npx vitest run</span>{" "}
          — 25 testów sprawdzających matrycę progów, zasady terenu, przerzuty Dowódcy, straty, pulę
          rozkazów, wymianę 2:1, utrzymanie i powtarzalność PRNG (w tym 500 losowych partii pod
          niezmienniki).
        </p>
        <ul className="mt-3 grid gap-3 text-sm text-zinc-400 md:grid-cols-3">
          <li>
            <span className="text-ember-300">Reguły są implementowalne.</span> Matryca progów, teren jako
            dodatek do progu atakujących, „6 trafia zawsze”, jednoczesne straty, przerzuty Dowódcy i
            wynik po liczbie żywych jednostek — wszystko jest czystą funkcją bez DOM.
          </li>
          <li>
            <span className="text-ember-300">Determinizm działa w przeglądarce.</span> Ten sam seed daje
            ten sam rzut, więc replay i testy „złotych seedów” z Etapu 0 nie wymagają środowiska
            serwerowego.
          </li>
          <li>
            <span className="text-ember-300">UI się nie kłóci z silnikiem.</span> Tutaj gracz może
            zmienić przydział kości i użyć przerzutów — to dokładnie interakcja, którą Etap 2 opisuje
            jako Modal Bitwy na stanie AWAITING_BATTLE_DECISION.
          </li>
        </ul>
      </Panel>
    </section>
  );
}
