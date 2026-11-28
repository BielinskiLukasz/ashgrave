import { DEPLOY_STEPS } from "@/data/report";
import { CheckItem, CodeBlock, Panel, SectionHeading, Tag } from "@/components/ui";

const VITE_CONFIG = `import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Repozytorium "ashgrave" -> GitHub Pages serwuje je pod /ashgrave/.
  // Sciezki relatywne dzialaja rowniez przy wlaczonym base: "/ashgrave/".
  base: "./",
  plugins: [react(), tailwindcss()],
  build: {
    // Statyczny bundle, bez zaleznosci od serwera.
    target: "es2020",
  },
});`;

const WORKFLOW = `name: deploy

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npx tsc --noEmit
      - run: npx vitest run
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4`;

const GITIGNORE = `# build
dist/
node_modules/

# zapisy lokalne (nigdy nie wchodza do repo)
*.local
coverage/`;

export function DeploymentSection() {
  return (
    <section id="wdrozenie" className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <SectionHeading
        kicker="06 · wdrożenie"
        title="Jak to trafia na GitHub Pages"
        description="Deploy to build statyczny plus jeden workflow. Decyzje z Decision Log (D7, D8) i plan Etapu 4 zakładają dokładnie tę ścieżkę — nie ma tu nic do wymyślania."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Panel>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-lg">Kroki publikacji</h3>
              <Tag tone="ember">Etap 4.1</Tag>
            </div>
            <ul className="space-y-2">
              {DEPLOY_STEPS.map((step) => (
                <CheckItem key={step}>{step}</CheckItem>
              ))}
            </ul>
            <p className="mt-4 text-xs text-zinc-500">
              Adres docelowy:{" "}
              <span className="font-mono text-ember-300">
                https://&lt;użytkownik&gt;.github.io/ashgrave/
              </span>{" "}
              (nazwa repo jest równocześnie nazwą podścieżki — stąd konieczność ustawienia base).
            </p>
          </Panel>

          <Panel>
            <h3 className="mb-2 text-lg">Co zostaje poza repo</h3>
            <CodeBlock code={GITIGNORE} language="gitignore" filename=".gitignore" />
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel>
            <h3 className="mb-2 text-lg">Konfiguracja Vite</h3>
            <p className="mb-3 text-xs text-zinc-500">
              Najważniejsza linijka w całym wdrożeniu. Bez niej build działa lokalnie, a po deployu
              przeglądarka szuka assetów pod ścieżkami z korzenia domeny i dostaje 404.
            </p>
            <CodeBlock code={VITE_CONFIG} language="ts" filename="vite.config.ts" />
          </Panel>

          <Panel>
            <h3 className="mb-2 text-lg">Workflow GitHub Actions</h3>
            <p className="mb-3 text-xs text-zinc-500">
              Deploy zablokowany przy czerwonych testach — typy, testy jednostkowe, niezmienniki i
              replay przechodzą przed publikacją.
            </p>
            <CodeBlock code={WORKFLOW} language="yaml" filename=".github/workflows/deploy.yml" />
          </Panel>
        </div>
      </div>

      <Panel className="mt-4 border-moss-400/25 bg-moss-400/[0.04] p-5">
        <h3 className="text-base">Weryfikacja po deployu (smoke-test)</h3>
        <ol className="mt-3 grid gap-3 text-sm text-zinc-400 md:grid-cols-2">
          <li>
            <span className="text-zinc-200">1.</span> Strona wczytuje się pod /ashgrave/ — brak błędów
            404 w konsoli (asset-y znajdują ścieżki).
          </li>
          <li>
            <span className="text-zinc-200">2.</span> Nowa partia 3 graczy i 4 graczy dojdzie do ekranu
            zwycięstwa lub limitu tur.
          </li>
          <li>
            <span className="text-zinc-200">3.</span> Zapis → odświeżenie strony (F5) → wznowienie
            partii, w tym w fazie AWAITING_BATTLE_DECISION.
          </li>
          <li>
            <span className="text-zinc-200">4.</span> Eksport .json → import w drugiej przeglądarce →
            ten sam stan gry.
          </li>
        </ol>
      </Panel>
    </section>
  );
}
