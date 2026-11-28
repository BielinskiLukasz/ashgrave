# Plan implementacji — Etap 4: Wdrożenie na GitHub Pages, strojenie i szlif v1 (v1.1)

## 1. Cel Etapu 4
Stabilne, samodzielne wydanie **v1** na **GitHub Pages**, **strojenie balansu na bazie symulacji** z botami Utility AI, bezpieczeństwo importu, dostępność i końcowy szlif UX.

**Zmiany względem v1:**
* Balans **nie jest tu pierwszym kontaktem** z liczbami: runner symulacji i pierwszy raport powstały w Etapie 0. Etap 4 to strojenie z docelowymi botami.
* Wersjonowanie zapisu (koperta) już istnieje od Etapu 0. Tu dochodzi walidator, migracje i przycinanie logów.
* Dodane: bezpieczeństwo importu, pełna dostępność (klawiatura, dotyk, daltonizm), CI.

---

## 2. Build i publikacja

### 2.1. Podścieżka `/<repo>/`
* Vite z `base: '/<nazwa-repozytorium>/'` (lub `'./'`); brak absolutnych ścieżek.
* Aplikacja w 100% po stronie przeglądarki, offline po pierwszym załadowaniu.
* **CI/CD:** GitHub Actions `.github/workflows/deploy.yml`: instalacja → `tsc --noEmit` → `vitest run` → `vite build` → deploy na Pages. Deploy zablokowany przy czerwonych testach.

### 2.2. Wersjonowanie zapisu
* Koperta `{ schemaVersion: "1.0.0", savedAt, gameState }` (od Etapu 0).
* Klucze: `strategy_v1_autosave`, `strategy_v1_slots`, `strategy_v1_last_setup`.
* **Obsługa niezgodnych wersji:** komunikat, możliwość resetu do czystej konfiguracji bez zawieszenia aplikacji. Tablica migracji `migrations[from→to]` gotowa na przyszłe wersje.

### 2.3. Przycinanie logów
* `turnLogs`: pełne wpisy tylko dla ostatnich `5` tur.
* Starsze tury kompresowane do `turnSummaries` (po jednej linii na bitwę i zdarzenie specjalne).
* Test rozmiaru: pełna partia 25 tur 4 graczy zapisuje się poniżej ustalonego budżetu `localStorage` (np. `1 MB`). Obsługa błędu `QuotaExceededError` z komunikatem i propozycją eksportu.

---

## 3. Symulacje i strojenie balansu

### 3.1. Runner
* Rozszerzenie runnera z Etapu 0 o boty Utility AI (`Łatwy`/`Normalny`/`Trudny`).
* Serie `200–500` partii dla układów 3 i 4 graczy i różnych kombinacji poziomów.
* Scenariusze brzegowe: starcia graniczne `A<->B`, bitwy wielostronne, deficyt utrzymania i redukcja, wymiana 2:1, pat (brak ataków).

### 3.2. Metryki i cele

| Metryka | Cel |
|---|---|
| Średnia długość partii (tryb łączony) | `12–20` tur |
| Odsetek partii kończonych limitem tur | niski, poniżej ustalonego progu |
| Ataki na turę na frakcję | `> 0,5` (brak patu). Jeśli za mało: rozszerzyć `attackFaces` |
| Płynność ekonomii | brak „martwych tur" i niekontrolowanej inflacji armii |
| Rola terenu i Dowódców | bonusy nagradzają planowanie, a twierdze nie są niezdobyte |
| Trójkąt jednostek | zbliżona użyteczność Piechoty/Kawalerii/Strzelców w całej partii |
| Przewaga pozycji startowej | brak istotnej przewagi jednej pozycji (win rate w tolerancji) |
| Kula śnieżna | lider po turze 6 nie wygrywa w ponad ustalonym odsetku partii |
| Sensowność `Trudny > Normalny > Łatwy` | wyraźna hierarchia win rate |

### 3.3. Pokrętła do strojenia (`gameConfig`)
`recruitCost`, `upkeep`, `production` prowincji, `maxOrderDice`, `attackFaces`, `maxBattleDice`, `rerollCap`, progi trafień i dodatki terenu, `recruitBatchSize`, `developCost`.
Każda zmiana strojenia zapisywana w `docs/balance_changelog.md` z wynikami przed/po.

---

## 4. Szlif UX/UI

### 4.1. `RulesModal` i tooltips
Zakładki:
1. **Przebieg tury** (planowanie → ekonomia → ruchy → bitwy → utrzymanie i zwycięstwo).
2. **Kości rozkazów i wymiana 2:1** (ścianki → rozkazy, limit i zakaz łańcuchowania).
3. **Walka:** matryca progów, `6 trafia zawsze`, **teren jako dodatek do progu atakujących**, Dowódca i przerzuty, wynik i odwrót.
4. **Zwycięstwo i remisy.**

Tooltips na prowincji, terenie, kościach i jednostkach.

### 4.2. Walidacja stanu i importu (`StateValidator`)
* Weryfikacja struktury: mapa, frakcje, zasoby, identyfikatory prowincji i armii, spójność referencji, wartości nieujemne, zgodność `phase`/`pendingBattle`.
* **Bezpieczeństwo importu:** plik `.json` jest daną niezaufaną. Walidacja schematu, limit rozmiaru, a wszystkie napisy z pliku renderowane przez `textContent`.
* Czytelne toasty przy uszkodzonym pliku lub nielegalnej akcji.

### 4.3. Dostępność i responsywność
* **Klawiatura:** `Tab` po prowincjach (`tabindex`), `Enter`/`Space` wybór, `Esc` anuluje wybraną kość lub tryb wymiany albo zamyka modal (z wyjątkiem obowiązkowej bitwy PvP). Widoczny fokus.
* **Dotyk:** brak funkcji dostępnych wyłącznie przez hover; tap otwiera tooltip/inspektor.
* **Daltonizm:** frakcje rozróżnialne herbem/wzorem, nie tylko kolorem; trafienia oznaczone ikonami i tekstem.
* **Skalowanie:** mapa i panele od `1280x720` po panoramiczne; tryb tabletu jako cel dodatkowy.
* Opcja wyłączenia animacji (`prefers-reduced-motion`).

---

## 5. Testy końcowe
* **CI:** typy, testy jednostkowe, niezmienniki, replay „złotych seedów".
* **Test zapisów:** zapis → odświeżenie → wznowienie w każdej fazie, w tym `AWAITING_BATTLE_DECISION`.
* **Test importu:** uszkodzony plik, stara wersja, plik z fałszywymi referencjami, bardzo duży plik.
* **Smoke-test na adresie produkcyjnym** (`https://<użytkownik>.github.io/<repo>/`): pełna partia 3 i 4 graczy (człowiek + boty oraz hot-seat).
* **Audyt dostępności:** nawigacja klawiaturą, kontrast, tryb dotykowy.

---

## 6. Definicja ukończenia v1
1. Pełna partia 3–4 frakcji od konfiguratora do ekranu zwycięstwa działa pod docelowym adresem.
2. Metryki z pkt 3.2 w założonych widełkach lub udokumentowane odstępstwa.
3. CI zielone, deploy zautomatyzowany.
4. Zapisy wersjonowane, walidowane, przycinane.
5. Dostępność klawiatury, dotyku i daltonizmu zweryfikowana.

---

## 7. Checklist

* **4.1** — Konfiguracja Vite `base`, workflow Actions, weryfikacja zasobów pod podścieżką.
* **4.2** — `StateValidator`, migracje, przycinanie logów, bezpieczeństwo importu.
* **4.3** — Strojenie z botami Utility AI (serie symulacji, `balance_changelog.md`).
* **4.4** — `RulesModal` i tooltips zgodne z regułami v1.1.
* **4.5** — Dostępność (klawiatura, dotyk, daltonizm, reduced motion), responsywność.
* **4.6** — Audyt końcowy i smoke-test na GitHub Pages.
