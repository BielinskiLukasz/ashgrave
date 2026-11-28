import { useEffect, useState } from "react";
import { cn } from "@/utils/cn";

const NAV = [
  { id: "werdykt", label: "Werdykt" },
  { id: "analiza", label: "Analiza" },
  { id: "architektura", label: "Architektura" },
  { id: "plan", label: "Plan etapów" },
  { id: "ryzyka", label: "Ryzyka" },
  { id: "demo", label: "Demo CoC" },
  { id: "wdrozenie", label: "Wdrożenie" },
  { id: "kroki", label: "Kolejne kroki" },
];

export function SiteHeader() {
  const [active, setActive] = useState("werdykt");

  useEffect(() => {
    const sections = NAV.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => Boolean(el),
    );
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: [0.05, 0.25, 0.6] },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <header className="sticky top-0 z-50 border-b border-ash-700/70 bg-ash-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <a href="#top" className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-ember-500/40 bg-ember-500/10 text-ember-300"
          >
            ✦
          </span>
          <span className="font-display text-base text-ember-200">
            ashgrave <span className="text-zinc-500">/ audyt</span>
          </span>
        </a>

        <nav aria-label="Sekcje raportu" className="order-3 w-full overflow-x-auto lg:order-none lg:w-auto">
          <ul className="flex gap-1 text-xs">
            {NAV.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={active === item.id ? "true" : undefined}
                  className={cn(
                    "inline-block rounded-md px-2.5 py-1.5 whitespace-nowrap transition-colors",
                    active === item.id
                      ? "bg-ember-500/15 text-ember-200"
                      : "text-zinc-400 hover:bg-ash-800 hover:text-zinc-200",
                  )}
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <span className="ml-auto hidden font-mono text-[11px] text-zinc-500 sm:block">
          v1.1 · GitHub Pages
        </span>
      </div>
    </header>
  );
}
