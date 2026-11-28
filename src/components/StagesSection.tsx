import { STAGES } from "@/data/report";
import { CheckItem, Panel, SectionHeading, Tag } from "@/components/ui";
import { cn } from "@/utils/cn";

export function StagesSection() {
  return (
    <section id="plan" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <SectionHeading
        kicker="03 · plan budowy"
        title="Pięć etapów, z których każdy kończy się grywalnym kawałkiem"
        description="Plan jest dobrze pokrojon: Etap 0 domyka cały silnik (walka, tura, zwycięstwo, symulacje), dopiero potem UI. Oszacowania czasowe są moje — dokumenty ich nie zawierają."
      />

      <div className="space-y-4">
        {STAGES.map((stage, index) => (
          <article key={stage.id} className="panel p-5">
            <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-ash-600 bg-ash-800 font-mono text-sm text-ember-300">
                    {stage.id}
                  </span>
                  <h3 className="text-lg">{stage.title}</h3>
                  <Tag tone="ember">{stage.estimate}</Tag>
                  {index === 0 ? <Tag tone="frost">najpierw</Tag> : null}
                  {index === STAGES.length - 1 ? <Tag tone="moss">wydanie v1</Tag> : null}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">{stage.scope}</p>
                <p className="mt-3 text-sm text-zinc-300">
                  <span className="font-mono text-[11px] tracking-widest text-zinc-500 uppercase">
                    Wynik:{" "}
                  </span>
                  {stage.outcome}
                </p>
              </div>
              <div className={cn("rounded-lg border border-ash-700/70 bg-ash-850/50 p-4")}>
                <p className="font-mono text-[11px] tracking-widest text-zinc-500 uppercase">
                  Definition of done
                </p>
                <ul className="mt-2 space-y-1.5">
                  {stage.done.map((item) => (
                    <CheckItem key={item}>{item}</CheckItem>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Panel className="p-5">
          <h3 className="text-base">Co możemy zrobić wcześniej, żeby zmniejszyć ryzyko</h3>
          <ul className="mt-3 space-y-2 text-sm text-zinc-400">
            <li>
              <span className="text-ember-300">Ustawić base w Vite już w Etapie 1</span> i wdrożyć
              pustą aplikację na Pages. Koszt: 15 minut. Zysk: żadnych niespodzianek w Etapie 4.
            </li>
            <li>
              <span className="text-ember-300">Zacząć od „pionowego plasterka”</span>: mapa + planowanie
              + jedno auto-rozstrzygnięcie bitwy, zanim powstanie pełny Modal Bitwy. Daje to
              grywalną wersję do pokazania po ~2 tygodniach.
            </li>
            <li>
              <span className="text-ember-300">Trzymać balans w gameConfig</span>, nie w kodzie — plan
              już to zakłada, więc strojenie nie wymaga przebudowy.
            </li>
          </ul>
        </Panel>
        <Panel className="p-5">
          <h3 className="text-base">Kamienie milowe grywalności (z planu)</h3>
          <ul className="mt-3 space-y-2 text-sm text-zinc-400">
            <li>
              <span className="text-zinc-200">Koniec Etapu 0:</span> headless partia 3–4 botów
              kończy się bez błędów, pierwszy raport balansu zapisany.
            </li>
            <li>
              <span className="text-zinc-200">Koniec Etapu 1:</span> człowiek gra hot-seat z
              wypełniaczami randomLegalBot.
            </li>
            <li>
              <span className="text-zinc-200">Koniec Etapu 3:</span> 1 człowiek + 2 boty Utility AI od
              konfiguratora do ekranu zwycięstwa.
            </li>
          </ul>
        </Panel>
      </div>
    </section>
  );
}
