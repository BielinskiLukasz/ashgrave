import { RISKS } from "@/data/report";
import { Panel, SectionHeading, Tag } from "@/components/ui";
import { cn } from "@/utils/cn";

export function RisksSection() {
  return (
    <section id="ryzyka" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <SectionHeading
        kicker="04 · ryzyka"
        title="Ryzyka z planu plus cztery, które wynikają z hostingu"
        description="Plan ma własną tabelę ryzyk — są one dobrze przemapowane na środki zaradcze. Dodałem do nich to, co wynika wyłącznie ze statycznego hostingu na Pages."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <div className="mb-3 flex items-center gap-2">
            <h3 className="text-lg">Z planu projektu</h3>
            <Tag tone="frost">{RISKS.filter((r) => r.source === "plan").length}</Tag>
          </div>
          <ul className="space-y-3">
            {RISKS.filter((risk) => risk.source === "plan").map((risk) => (
              <li key={risk.risk} className="rounded-lg border border-ash-700/70 bg-ash-850/50 p-3">
                <p className="text-sm text-zinc-200">{risk.risk}</p>
                <p className="mt-1 text-xs text-zinc-500">
                  <span className="text-moss-400">Środek: </span>
                  {risk.mitigation}
                </p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel>
          <div className="mb-3 flex items-center gap-2">
            <h3 className="text-lg">Specyficzne dla GitHub Pages</h3>
            <Tag tone="ember">{RISKS.filter((r) => r.source === "hosting").length}</Tag>
          </div>
          <ul className="space-y-3">
            {RISKS.filter((risk) => risk.source === "hosting").map((risk) => (
              <li
                key={risk.risk}
                className={cn("rounded-lg border border-ember-500/25 bg-ember-500/[0.04] p-3")}
              >
                <p className="text-sm text-zinc-200">{risk.risk}</p>
                <p className="mt-1 text-xs text-zinc-500">
                  <span className="text-moss-400">Środek: </span>
                  {risk.mitigation}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel className="mt-4 p-5">
        <h3 className="text-base">Największe ryzyko projektu nie jest hostingowe</h3>
        <p className="mt-2 text-sm leading-relaxed text-zinc-400">
          Hosting jest trywialny — build statyczny i jeden workflow. Prawdziwym ryzykiem jest{" "}
          <span className="text-ember-300">balans</span>: plan sam to wskazuje (metryki ataków na turę,
          kula śnieżna, martwe tury ekonomii). Dlatego dobrym pomysłem jest trzymanie się kolejności
          etapów — silnik i runner symulacji przed UI — żeby strojenie opierało się na liczbach, a nie
          na wrażeniach z pojedynczych partii. Etap 0 to też moment, w którym widać, czy 18 prowincji i
          pula 4–5 kości dają partie w widełkach 12–20 tur.
        </p>
      </Panel>
    </section>
  );
}
