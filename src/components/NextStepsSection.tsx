import { Panel, SectionHeading, Tag } from "@/components/ui";

const DECISIONS = [
  {
    q: "Zaczynamy od pełnego Etapu 0 czy od pionowego plasterka?",
    a: "Plan zaleca kompletny silnik w Etapie 0 (walka, tura, zwycięstwo, symulacje). Alternatywa: najpierw mapa + planowanie + jedna bitwa, żeby mieć co pokazać po tygodniu. Moja rekomendacja: kompletny Etap 0, bo właśnie tam wychodzą na jaw problemy balansu.",
  },
  {
    q: "Czy testy i CI mają być od początku?",
    a: "Tak. Vitest + workflow z Etapu 4 warto postawić od razu — w planie testy są warunkiem ukończenia każdego etapu, a dodanie CI później wymaga poprawiania zaległych testów.",
  },
  {
    q: "Czy mobilność jest w zakresie v1?",
    a: "Plan mówi „desktop-first, tablet jako cel dodatkowy”. Mapa SVG i tacka kości da się zrobić responsywnie, ale interaktywny Modal Bitwy z przerzutami jest wygodny głównie na większym ekranie.",
  },
  {
    q: "Kto dostarcza mapę i fabułę?",
    a: "Dane mapy (18 prowincji, tereny, produkcja, warianty 3/4) trzeba zaprojektować razem z testem symetrii. Nazwy i klimat można ograć samym tekstem, bez assetów — co pasuje do „minimalistycznego dark fantasy” z planu.",
  },
];

const NEXT = [
  "Postawić szkielet repo: TS + Vite + Vitest, katalog src/engine, base: './' i workflow deploy.yml z pustą stroną.",
  "Zaimplementować gameConfig, typy i PRNG (0.2) — razem z pierwszym testem determinizmu.",
  "Zaprojektować mapę 18 prowincji z wariantami 3/4 i testem symetrii (0.3).",
  "Przejść przez checklist 0.4–0.8 i uruchomić pierwsze 200 partii headless.",
];

export function NextStepsSection() {
  return (
    <section id="kroki" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <SectionHeading
        kicker="07 · decyzje przed startem"
        title="Co potrzebuję od Ciebie, żeby ruszyła produkcja"
        description="Technicznie nie ma blokad. Zostają cztery decyzje produktowe, które wpływają na kolejność pracy — i pierwsze zadania, które mogę wykonać od razu po ich potwierdzeniu."
      />

      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4">
          {DECISIONS.map((item) => (
            <Panel key={item.q} className="p-5">
              <h3 className="text-base">{item.q}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.a}</p>
            </Panel>
          ))}
        </div>

        <Panel className="h-fit p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="text-lg">Pierwsze zadania (Etap 0)</h3>
            <Tag tone="ember">start</Tag>
          </div>
          <ol className="space-y-3">
            {NEXT.map((item, index) => (
              <li key={item} className="flex gap-3 text-sm">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-ash-600 bg-ash-800 font-mono text-xs text-ember-300">
                  {index + 1}
                </span>
                <span className="text-zinc-400">{item}</span>
              </li>
            ))}
          </ol>

          <div className="mt-5 rounded-lg border border-ash-700 bg-ash-850/60 p-4">
            <p className="font-mono text-[11px] tracking-widest text-zinc-500 uppercase">Werdykt</p>
            <p className="mt-1.5 text-sm text-zinc-300">
              GitHub Pages jest wystarczającym hostingiem dla Ashgrave v1.1. Jedyny warunek, którego
              nie można pominąć, to ustawienie <span className="font-mono text-ember-300">base</span>{" "}
              w Vite i trzymanie się konwencji nazw plików.
            </p>
          </div>
        </Panel>
      </div>
    </section>
  );
}
