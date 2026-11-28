# Plan projektu gry turowej — v1.1 i wizja rozwoju

## 1. Założenia projektu

* **Platforma:** aplikacja webowa na **GitHub Pages** (statyczny frontend, bez backendu). Zapis w `localStorage` + eksport/import `.json`.
* **Stack (zdecydowany):** **TypeScript + Vite + Vitest**.
  * `base` w Vite rozwiązuje podścieżkę `/<repo>/`.
  * Typy TS chronią strukturę `GameState`.
  * Vitest uruchamia testy silnika i symulacje headless w Node.
  * UI: lekki framework lub Vanilla TS (decyzja w Etapie 1; silnik od niego niezależny).
* **Tryby gry:** hot-seat oraz gracze + boty AI, oba od pierwszego grywalnego prototypu.
* **Klimat:** w v1 minimalistyczny dark fantasy / wargame, bez blokowania się grafiką.
* **Mapa:** jedna mapa **18 prowincji** dla 3 lub 4 frakcji, z wariantami startowymi; fundament pod generowanie proceduralne po v1.
* **Ekonomia:** trzy zasoby (złoto, ludzie, zasoby), liczby startowe w `gameConfig`, **stroione symulacją od Etapu 0**.
* **Walka:** pula kości zależna od jednostek, matryca trafień, teren modyfikuje progi atakującego, Dowódca daje przerzuty. Pełne reguły w `dokladne_reguly_gry_v1_1.md`.
* **Tura:** pula kości rozkazów + jednoczesne planowanie i wspólne rozstrzyganie. Boty planują z migawki początku tury.
* **Zwycięstwo:** eliminacja, kontrola `k` z `n` kluczowych prowincji lub tryb łączony.

---

## 2. Decyzje architektoniczne (Decision Log)

| # | Decyzja | Uzasadnienie |
|---|---|---|
| D1 | Silnik jako **maszyna stanów** `advance(state, input?) → state` z fazą `AWAITING_BATTLE_DECISION` i polem `pendingBattle` | Interaktywny modal bitwy musi przerywać rozstrzyganie. Auto-tryb (boty, Tryb B) to ta sama maszyna w pętli |
| D2 | Teren = **dodatek do progu trafienia atakującego** | Dodatkowe kości obrońcy nie miały typu jednostki i łamały matrycę |
| D3 | Wynik bitwy: więcej żywych jednostek wygrywa, remis dla obrońcy, jawne reguły odwrotu | Bez tego silnik nie miał odpowiedzi na „kto wygrał" |
| D4 | Starcia wielostronne wg **inicjatywy**, nie losowo | Rotacja inicjatywy jest sprawiedliwa i powtarzalna |
| D5 | **Inicjatywa rotuje co turę**; boty planują z `planningSnapshot` | Eliminuje przewagę informacyjną ostatniego gracza |
| D6 | Prowincja kluczowa = wyłącznie flaga `isKeyProvince` | Rozdzielenie terenu i wartości strategicznej |
| D7 | Klucze `localStorage`: `strategy_v1_autosave`, `strategy_v1_slots`, `strategy_v1_last_setup` | Jeden prefiks w całym projekcie |
| D8 | Koperta zapisu `{ schemaVersion: "1.0.0", savedAt, gameState }` od Etapu 0 | Brak późniejszej migracji formatu |
| D9 | **Kompletny silnik w Etapie 0** (walka, tura, zwycięstwo) + `randomLegalBot` + runner symulacji | Wczesny kontakt z balansem i testowalność UI |
| D10 | Liczba graczy **3–4** wszędzie | Spójność dokumentów |
| D11 | Wspólny `battleEstimator` dla bota i UI | Jedno źródło prawdy o szansach |
| D12 | Szum bota z osobnego strumienia PRNG (`aiRngState`) | Replay i testy deterministyczne |

---

## 3. Plan budowy — etapy

| Etap | Zakres | Wynik |
|---|---|---|
| **0** | Kompletny silnik: dane, walka (auto), tura, zwycięstwo, storage z kopertą, `randomLegalBot`, runner symulacji, mapa 18 prowincji z wariantami 3/4 graczy | Przetestowany silnik + pierwsze liczby balansu |
| **1** | UI: layout, mapa SVG, tacka kości, planowanie, hot-seat, auto-rozstrzyganie bitew z logiem, persystencja (podetapy 1A i 1B) | Grywalna partia hot-seat (z `randomLegalBot`) |
| **2** | Interaktywny Modal Bitwy, Dziennik tury, Battle Inspector, estymator szans, „auto-rozstrzygnij pozostałe" | Pełna interakcja bitewna |
| **3** | Konfigurator partii, Utility AI (3 poziomy), ekran zwycięstwa | Pełna pętla gra → koniec |
| **4** | Deploy na GitHub Pages, strojenie na bazie symulacji, a11y, bezpieczeństwo importu, szlif | Wydanie v1 |
| **5** | Po v1: generator map, rozbudowa ekonomii i walki, asymetryczne cele | Iteracje |

### Kamienie milowe grywalności
* **Koniec Etapu 0:** headless partia 3–4 `randomLegalBot` kończy się bez błędów, wynik strojenia pierwszej ekonomii zapisany w raporcie.
* **Koniec Etapu 1:** człowiek gra hot-seat z wypełniaczami `randomLegalBot`.
* **Koniec Etapu 3:** gra 1 człowiek + 2 boty Utility AI od konfiguratora do ekranu zwycięstwa.

---

## 4. Ryzyka i środki zaradcze

| Ryzyko | Środek |
|---|---|
| Zbyt rzadkie ataki (`ATTACK` tylko z `COMMAND`/`JOKER`) → pat | Metryka „ataki na turę" w symulacji, konfigurowalne `attackFaces` |
| Kula śnieżna lidera | Niski sufit kości (`maxOrderDice = 5`), ocena zagrożenia liderem w AI |
| Doom stack | `maxBattleDice = 10` |
| Eksplozja kandydatów ruchu w AI | Szablony podziału armii (cała / połowa / bez garnizonu) |
| Rozrost `localStorage` | Przycinanie `turnLogs` (Etap 4) |
| Niezaufany import JSON | Walidacja + render przez `textContent` |
| Tedium wielu bitew | „Auto-rozstrzygnij pozostałe" (Etap 2) |

---

## 5. Definicja ukończenia v1

1. Partia 3–4 frakcji od konfiguratora do ekranu zwycięstwa na GitHub Pages.
2. Średnia długość partii mieści się w `12–20` tur w symulacjach.
3. Testy silnika (w tym replay z „złotymi" seedami i niezmienniki) przechodzą w CI.
4. Zapisy są wersjonowane i walidowane.
