import { ArchitectureSection } from "@/components/ArchitectureSection";
import { DemoSection } from "@/components/DemoSection";
import { DeploymentSection } from "@/components/DeploymentSection";
import { FeasibilitySection } from "@/components/FeasibilitySection";
import { Hero } from "@/components/Hero";
import { NextStepsSection } from "@/components/NextStepsSection";
import { RisksSection } from "@/components/RisksSection";
import { SiteHeader } from "@/components/SiteHeader";
import { StagesSection } from "@/components/StagesSection";

export default function App() {
  return (
    <div id="top" className="min-h-screen">
      <SiteHeader />

      <main>
        <Hero />
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <hr className="border-ash-700/60" />
        </div>
        <FeasibilitySection />
        <ArchitectureSection />
        <StagesSection />
        <RisksSection />
        <DemoSection />
        <DeploymentSection />
        <NextStepsSection />
      </main>

      <footer className="border-t border-ash-700/60 py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 text-xs text-zinc-500 sm:px-6">
          <p>
            Audyt oparty o dokumenty z{" "}
            <span className="font-mono text-zinc-400">BielinskiLukasz/ashgrave</span> ·{" "}
            <span className="font-mono">planning/plan_projektu_gry_turowej_v1_1.md</span>,{" "}
            <span className="font-mono">dokladne_reguly_gry_v1_1.md</span> i plany etapów 0–4.
          </p>
          <p>
            Demo w sekcji „Dowód koncepcji” to fragment reguł v1.1 zaimplementowanych w TypeScript —
            działa w całości po stronie przeglądarki, co jest dowodem wykonalności hostingu na GitHub
            Pages. Licencja projektu: MIT.
          </p>
        </div>
      </footer>
    </div>
  );
}
