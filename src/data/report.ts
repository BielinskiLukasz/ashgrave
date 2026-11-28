export type Status = "ok" | "config" | "risk";

export interface FeasibilityItem {
  id: string;
  area: string;
  requirement: string;
  status: Status;
  verdict: string;
}

export const STATUS_META: Record<Status, { label: string; className: string }> = {
  ok: { label: "Spełnione", className: "border-moss-400/40 bg-moss-400/10 text-moss-400" },
  config: { label: "Wymaga konfiguracji", className: "border-ember-400/40 bg-ember-400/10 text-ember-300" },
  risk: { label: "Do obserwowania", className: "border-blood-400/40 bg-blood-400/10 text-blood-400" },
};

export const FEASIBILITY: FeasibilityItem[] = [
  {
    id: "static",
    area: "Hosting",
    requirement: "GitHub Pages serwuje wyłącznie pliki statyczne (HTML/CSS/JS).",
    status: "ok",
    verdict:
      "Gra jest w 100% klientem — SPA bez renderowania po stronie serwera. Build Vite produkuje katalog dist/, który Pages serwuje bez żadnej adaptacji.",
  },
  {
    id: "backend",
    area: "Architektura",
    requirement: "Czy plan wymaga backendu?",
    status: "ok",
    verdict:
      "Nie. Tryby gry to hot-seat i człowiek + boty AI — cała logika (silnik, PRNG, walidacja, AI) działa w przeglądarce. Zero endpointów, zero bazy danych.",
  },
  {
    id: "determinism",
    area: "Silnik",
    requirement: "Powtarzalność partii i testy replay („złote seedy”).",
    status: "ok",
    verdict:
      "PRNG w kliencie z dwoma strumieniami (rngState / aiRngState) daje deterministyczne wyniki. Replay i testy Vitest uruchamiają ten sam kod co przeglądarka — bez serwera.",
  },
  {
    id: "storage",
    area: "Zapis",
    requirement: "localStorage pod autosave, sloty i ostatni setup.",
    status: "config",
    verdict:
      "Działa na Pages (per-origin, budżet ~5 MB). Wymaga przycinania turnLogs do 5 tur, kompresji do turnSummaries i obsługi QuotaExceededError — wszystko jest przewidziane w Etapie 4.",
  },
  {
    id: "json",
    area: "Zapis",
    requirement: "Eksport / import partii jako .json.",
    status: "ok",
    verdict:
      "File API + Blob działają bez serwera. Plik z importu traktujemy jak dane niezaufane: walidacja schematu, limit rozmiaru, render nazw przez textContent.",
  },
  {
    id: "base",
    area: "Build",
    requirement: "Pages serwuje repozytorium pod podścieżką /ashgrave/, nie z korzenia domeny.",
    status: "config",
    verdict:
      "Najważniejszy punkt konfiguracyjny: base w Vite musi być '/ashgrave/' albo './' (ścieżki relatywne). Bez tego po deployu widaż białą stronę i brak assetów.",
  },
  {
    id: "routing",
    area: "Build",
    requirement: "Nawigacja wewnątrz aplikacji.",
    status: "config",
    verdict:
      "Plan nie zakłada routera — jedna strona + stany. Jeśli pojawi się nawigacja, używać hash-routera: Pages nie obsługuje przepisywania ścieżek SPA (404 przy odświeżeniu deep linka).",
  },
  {
    id: "case",
    area: "Build",
    requirement: "Nazwy plików i importów.",
    status: "risk",
    verdict:
      "Serwer Pages działa na Linuxie i rozróżnia wielkość liter. Konwencja: tylko małe litery, rozszerzenia w importach, bez importów typu './Map' vs './map'.",
  },
  {
    id: "bundle",
    area: "Wydajność",
    requirement: "Rozmiar bundla i liczba zależności.",
    status: "ok",
    verdict:
      "Silnik to czysty TypeScript bez ciężkich bibliotek. Trzymamy się lekko: React + Tailwind, bez fizyki, bez dużych assetów. Docelowo pojedynczy bundel rzędu setek KB.",
  },
  {
    id: "offline",
    area: "Wydajność",
    requirement: "Gra po pierwszym załadowaniu działa offline.",
    status: "ok",
    verdict:
      "Statyczny bundle z cache'owalnymi assetami wystarcza. Service worker / PWA jest opcjonalny — nie blokuje wdrożenia.",
  },
  {
    id: "secrets",
    area: "Bezpieczeństwo",
    requirement: "Brak kluczy API, tokenów i backendu w repo.",
    status: "ok",
    verdict:
      "Nie ma czego ukrywać: cały kod jest publiczny z założenia. Jedyny wektor to import .json — obsługiwany walidacją.",
  },
  {
    id: "legal",
    area: "Prawnie",
    requirement: "Ciasteczka, tracking, dane osobowe.",
    status: "ok",
    verdict:
      "Brak ciastecz i trackingu — nie ma obowiązku zgód. Zapisy partii zostają w przeglądarce gracza.",
  },
];

export interface EngineModule {
  name: string;
  responsibility: string;
  client: boolean;
}

export const ENGINE_MODULES: EngineModule[] = [
  { name: "rng.ts", responsibility: "PRNG z ziarnem, dwa strumienie: gra + szum botów", client: true },
  { name: "gameConfig.ts", responsibility: "Typy, koszty, utrzymanie, matryca progów, teren", client: true },
  { name: "dice.ts", responsibility: "Rozmiar puli rozkazów, rzut ścianek, wymiana 2:1", client: true },
  { name: "validation.ts", responsibility: "Legalność rozkazów (własność, sąsiedztwo, zasoby, ścianki)", client: true },
  { name: "battleEstimator.ts", responsibility: "Oczekiwane trafienia i szansa wygranej — UI i bot", client: true },
  { name: "combat.ts", responsibility: "Pula kości, przydział, przerzuty, jednoczesne straty, odwrót", client: true },
  { name: "turnResolver.ts", responsibility: "Maszyna stanów advance(state, input?)", client: true },
  { name: "victory.ts", responsibility: "Eliminacja, próg k/n, limit tur, remisy, tie-breakery", client: true },
  { name: "storage.ts", responsibility: "localStorage + koperta wersji + eksport/import", client: true },
  { name: "bots/randomLegalBot.ts", responsibility: "Bot losujący wyłącznie legalne rozkazy", client: true },
  { name: "bots/utilityAi.ts", responsibility: "Utility AI: boardEvaluator + candidateScorer (Etap 3)", client: true },
  { name: "sim/runner.ts", responsibility: "Headless runner partii i metryki balansu", client: true },
  { name: "Serwer / baza / API", responsibility: "— nie istnieje —", client: false },
];

export interface Stage {
  id: string;
  title: string;
  scope: string;
  outcome: string;
  estimate: string;
  done: string[];
}

export const STAGES: Stage[] = [
  {
    id: "0",
    title: "Etap 0 — kompletny silnik i dane",
    scope:
      "Typy + gameConfig, mapa 18 prowincji z wariantami 3/4, dice + validation, combat + battleEstimator, turnResolver jako maszyna stanów, victory, storage z kopertą, randomLegalBot, runner symulacji.",
    outcome: "Przetestowany silnik bez UI, headless partie 3–4 botów, pierwszy raport balansu.",
    estimate: "6–10 dni",
    done: [
      "Pełny schemat GameState + koperta zapisu",
      "Testy: jednostkowe, niezmienniki, replay, 200+ partii symulacji",
      "Metryki: długość partii, ataki/turę, martwe tury ekonomii",
    ],
  },
  {
    id: "1",
    title: "Etap 1 — UI, mapa SVG, hot-seat",
    scope:
      "Layout 4 strefy, renderer mapy SVG (18 prowincji, szlaki, tereny, herby), tacka kości, planowanie, wymiana 2:1, cofanie, auto-rozstrzyganie bitew z logiem, autosave + sloty + import/export, ekran startowy.",
    outcome: "Grywalna partia hot-seat (ludzie + randomLegalBot) z zapisem i wznowieniem.",
    estimate: "6–9 dni",
    done: [
      "Podziały 1A (szkielet + mapa) i 1B (planowanie + persystencja)",
      "Dostępność: tabindex/Enter/Space na prowincjach, herb obok koloru",
      "Zapis po zmianie fazy i wznowienie po odświeżeniu",
    ],
  },
  {
    id: "2",
    title: "Etap 2 — interaktywna walka i dziennik",
    scope:
      "Modal Bitwy podpięty pod AWAITING_BATTLE_DECISION, przydział i przerzuty ręcznie, Battle Inspector, estymator szans, „auto-rozstrzygnij pozostałe”, dziennik tury z sekcjami.",
    outcome: "Pełna interakcja bitewna i czytelne źródło wyników.",
    estimate: "5–7 dni",
    done: [
      "PvP zawsze Tryb A, PvE przełączalne, bot vs bot auto",
      "Test: auto-rozstrzygnij = ręczne optymalne przydziały (ten sam seed)",
      "Logi zgodne z końcowym stanem armii",
    ],
  },
  {
    id: "3",
    title: "Etap 3 — konfigurator, Utility AI, ekran zwycięstwa",
    scope:
      "Presety i szczegółowe ustawienia partii, Utility AI w 3 poziomach trudności, ocena zagrożenia liderem, ekran podsumowania z tie-breakerami, podgląd po końcu gry.",
    outcome: "Pełna pętla: konfigurator → partia z botami → ekran zwycięstwa.",
    estimate: "5–7 dni",
    done: [
      "Ten sam seed + ustawienia = ta sama partia",
      "Bot nie generuje nielegalnych rozkazów (500+ partii)",
      "Hierarchia Trudny > Normalny > Łatwy",
    ],
  },
  {
    id: "4",
    title: "Etap 4 — wdrożenie, strojenie, szlif",
    scope:
      "Vite base + workflow Actions, StateValidator i migracje zapisu, przycinanie logów, strojenie balansu seriami symulacji, RulesModal, pełna dostępność, smoke-test na Pages.",
    outcome: "Wydanie v1 pod https://<użytkownik>.github.io/ashgrave/.",
    estimate: "3–5 dni",
    done: [
      "CI: tsc --noEmit → vitest run → vite build → deploy",
      "Test rozmiaru zapisu (25 tur, 4 graczy) i QuotaExceededError",
      "Klawiatura, dotyk, daltonizm, prefers-reduced-motion",
    ],
  },
];

export interface Risk {
  risk: string;
  mitigation: string;
  source: "plan" | "hosting";
}

export const RISKS: Risk[] = [
  {
    risk: "Zbyt rzadkie ataki (ATTACK tylko z COMMAND/JOKER) → pat",
    mitigation: "Metryka „ataki na turę” w symulacji, konfigurowalny attackFaces.",
    source: "plan",
  },
  {
    risk: "Kula śnieżna lidera",
    mitigation: "Niski sufit kości (maxOrderDice = 5), ocena zagrożenia liderem w AI.",
    source: "plan",
  },
  {
    risk: "Doom stack",
    mitigation: "maxBattleDice = 10 — nadmiar jednostek to „mięso” na straty.",
    source: "plan",
  },
  {
    risk: "Eksplozja kandydatów ruchu w AI",
    mitigation: "Szablony podziału armii: cała / połowa / bez garnizonu.",
    source: "plan",
  },
  {
    risk: "Rozrost localStorage",
    mitigation: "Przycinanie turnLogs do 5 tur + turnSummaries, obsługa quota.",
    source: "plan",
  },
  {
    risk: "Niezaufany import JSON",
    mitigation: "Walidacja schematu, limit rozmiaru, render przez textContent.",
    source: "plan",
  },
  {
    risk: "Tedium wielu bitew",
    mitigation: "„Auto-rozstrzygnij pozostałe” + domyślny Tryb B dla małych stawek.",
    source: "plan",
  },
  {
    risk: "Biała strona po deployu (zły base w Vite)",
    mitigation: "base: './' (ścieżki relatywne) + smoke-test na docelowym adresie w Etapie 4.",
    source: "hosting",
  },
  {
    risk: "404 po odświeżeniu deep linka",
    mitigation: "Bez routera w v1; jeśli potrzeba — hash routing, nie history API.",
    source: "hosting",
  },
  {
    risk: "Różnice wielkości liter między dev a serwerem Pages",
    mitigation: "Konwencja nazw plików (małe litery) sprawdzana w CI.",
    source: "hosting",
  },
  {
    risk: "Jedna mapa = monotonia po 3 partiach",
    mitigation: "Warianty 3/4 graczy w v1; generator proceduralny po v1 (Etap 5).",
    source: "hosting",
  },
];

export const REPO_STATE = [
  { label: "Commits", value: "1", note: "docs: add planning docs" },
  { label: "Kod produkcyjny", value: "0 plików", note: "repo zawiera wyłącznie planning/" },
  { label: "Dokumentacja", value: "7 plików, ~2400 linii", note: "plan projektu, reguły v1.1, plany etapów 0–4" },
  { label: "Licencja", value: "MIT", note: "Copyright (c) 2026 Łukasz Bieliński" },
  { label: "CI / workflow", value: "brak", note: "do dodania w Etapie 4" },
];

export const DEPLOY_STEPS = [
  "Ustawić base w Vite na './' (lub '/ashgrave/') — inaczej assets nie znajdą ścieżek.",
  "Dodać .github/workflows/deploy.yml: install → tsc --noEmit → vitest run → vite build → deploy Pages.",
  "Włączyć w repo: Settings → Pages → Source: GitHub Actions.",
  "Zweryfikować adres https://<użytkownik>.github.io/ashgrave/ smoke-testem pełnej partii 3 i 4 graczy.",
  "Sprawdzić, że dist/ jest w .gitignore (deploy robi workflow, nie commit).",
];
