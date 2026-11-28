import { REPO_STATE } from "@/data/report";
import { Panel, StatCard, Tag } from "@/components/ui";

const PILLARS = [
  {
    title: "Zero backendu",
    body: "Hot-seat i gracze + boty AI — cała logika (silnik, PRNG, walidacja, AI) działa w przeglądarce. GitHub Pages serwuje tylko pliki statyczne, więc nie brakuje nam niczego.",
    icon: "🧠",
  },
  {
    title: "Determinizm w kliencie",
    body: "PRNG z ziarnem i dwa strumienie (gra + szum botów) dają powtarzalne partie. Ten sam kod przechodzi testy replay w Vitest i działą w UI.",
    icon: "🎲",
  },
  {
    title: "Zapis lokalny",
    body: "localStorage + eksport/import .json: autosave, sloty i ostatni setup. Bez serwera i bez kont gracza — wszystko zostaje w jego przeglądarce.",
    icon: "💾",
  },
];

export function Hero() {
  return (
    <section id="werdykt" className="mx-auto max-w-7xl px-4 pt-12 pb-4 sm:px-6">
      <div className="grid gap-8 lg:grid-cols-[1.35fr_1fr] lg:items-start">
        <div>
          <p className="font-mono text-xs tracking-[0.3em] text-ember-500 uppercase">
            Audyt techniczny · plan v1.1
          </p>
          <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">
            Ashgrave na GitHub Pages — <span className="text-ember-400">damy radę</span>
          </h1>
          <p className="mt-5 max-w-2xl text-zinc-400">
            Przeczytałem wszystkie 7 dokumentów z <span className="font-mono text-zinc-300">planning/</span>{" "}
            (plan projektu, dokładne reguły v1.1 i plany etapów 0–4). Wniosek jest jednoznaczny:
            projekt jest od początku zaprojektowany pod statyczny hosting — nie ma w nim żadnego
            elementu, którego GitHub Pages nie obsłuży. Wymagana jest poprawna konfiguracja builda
            (podścieżka <span className="font-mono text-ember-300">/ashgrave/</span>) i przestrzeganie
            kilku konwencji.
          </p>

          <div className="mt-6 flex flex-wrap gap-2">
            <Tag tone="moss">Wykonalne bez zmian w architekturze</Tag>
            <Tag tone="ember">Wymaga konfiguracji base w Vite</Tag>
            <Tag tone="frost">Stack: TypeScript + Vite + Vitest</Tag>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {PILLARS.map((pillar) => (
              <Panel key={pillar.title} className="p-4">
                <p aria-hidden="true" className="text-2xl">
                  {pillar.icon}
                </p>
                <h3 className="mt-2 text-base">{pillar.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{pillar.body}</p>
              </Panel>
            ))}
          </div>
        </div>

        <Panel className="p-5">
          <h2 className="text-lg">Stan repozytorium</h2>
          <p className="mt-1 text-xs text-zinc-500">
            BielinskiLukasz/ashgrave · jeden commit, wyłącznie dokumentacja.
          </p>
          <dl className="mt-4 space-y-3">
            {REPO_STATE.map((item) => (
              <div key={item.label} className="border-b border-ash-700/60 pb-2 last:border-0">
                <dt className="font-mono text-[11px] tracking-widest text-zinc-500 uppercase">
                  {item.label}
                </dt>
                <dd className="mt-0.5 flex flex-wrap items-baseline gap-2">
                  <span className="font-display text-lg text-zinc-100">{item.value}</span>
                  <span className="text-xs text-zinc-500">{item.note}</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <StatCard label="Szacunek całości v1" value="25–38 dni" note="1 osoba, etapy 0–4" accent />
            <StatCard label="Grywalny MVP" value="12–19 dni" note="etapy 0 + 1 (hot-seat)" />
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-zinc-600">
            Szacunki są moje, nie wynikają z dokumentów — opierają się na zakresie checklist z planów
            etapów. Dokumenty nie zawierają osiągów czasowych.
          </p>
        </Panel>
      </div>
    </section>
  );
}
