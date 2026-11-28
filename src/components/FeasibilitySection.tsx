import { FEASIBILITY, STATUS_META, type Status } from "@/data/report";
import { SectionHeading } from "@/components/ui";
import { cn } from "@/utils/cn";

const FILTERS: { id: "all" | Status; label: string }[] = [
  { id: "all", label: "Wszystkie" },
  { id: "ok", label: "Spełnione" },
  { id: "config", label: "Wymaga konfiguracji" },
  { id: "risk", label: "Do obserwowania" },
];

export function FeasibilitySection() {
  const counts = {
    all: FEASIBILITY.length,
    ok: FEASIBILITY.filter((i) => i.status === "ok").length,
    config: FEASIBILITY.filter((i) => i.status === "config").length,
    risk: FEASIBILITY.filter((i) => i.status === "risk").length,
  };

  return (
    <section id="analiza" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <SectionHeading
        kicker="01 · analiza hostingowa"
        title="Czy GitHub Pages to wystarczające miejsce dla tej gry?"
        description="Przeszedłem przez wymagania wynikające z planu i sprawdziłem każde pod kątem tego, co Pages potrafi zrobić. Nic nie wymaga serwera — jedyny punkt, który realnie może zepsuć deploy, to podścieżka repozytorium."
      />

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <span
            key={filter.id}
            className={cn(
              "tag",
              filter.id === "all"
                ? "border-ash-600 bg-ash-800 text-zinc-300"
                : STATUS_META[filter.id as Status].className,
            )}
          >
            {filter.label} · {counts[filter.id]}
          </span>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {FEASIBILITY.map((item) => {
          const meta = STATUS_META[item.status];
          return (
            <article key={item.id} className="panel flex flex-col p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-[11px] tracking-widest text-zinc-500 uppercase">
                  {item.area}
                </span>
                <span className={cn("tag", meta.className)}>{meta.label}</span>
              </div>
              <h3 className="mt-3 text-base leading-snug">{item.requirement}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.verdict}</p>
            </article>
          );
        })}
      </div>

      <div className="mt-6 panel border-ember-500/30 bg-ember-500/[0.05] p-5">
        <h3 className="text-base">Podsumowanie analizy</h3>
        <p className="mt-2 text-sm text-zinc-400">
          Z 12 sprawdzonych wymagań <span className="text-moss-400">8 jest spełnionych od razu</span>,{" "}
          <span className="text-ember-300">3 wymaga świadomej konfiguracji</span> (base w Vite, routing,
          przycinanie logów), a <span className="text-blood-400">1 to przyzwolenie na konwencję</span>{" "}
          (wielkość liter w nazwach plików). Żaden z tych punktów nie zmienia architektury — to
          ustawienia builda i DevOps, które robią się w Etapie 4 (a base warto zrobić w Etapie 1, żeby
          deploy można było przetestować od samego początku).
        </p>
      </div>
    </section>
  );
}
