# Plan implementacji — Etap 3: Konfigurator, Bot Utility AI i ekran zwycięstwa (v1.1)

## 1. Cel Etapu 3
Pełna konfiguracja partii (ekran startowy i presety), **bot Utility AI** w trzech poziomach trudności oraz **ekran podsumowania** partii.

**Zmiany względem v1:**
* `victoryEvaluator` i reguły remisów są już w silniku (Etap 0). Etap 3 dodaje tylko ich prezentację w UI.
* Bot korzysta ze wspólnego `battleEstimator` i działa z `planningSnapshot`.
* Szum bota z osobnego strumienia PRNG, więc partie z botami są powtarzalne dla danego seeda.
* Dodana ocena zagrożenia liderem (anty-kingmaking).

---

## 2. Konfigurator (`GameSetupModal`)

### 2.1. Presety

| Preset | Skład | Zwycięstwo | Limit |
|---|---|---|---|
| **Szybkie starcie (3 graczy)** | 1 Człowiek + 2 AI (Normalny) | `k=4` z `n=6` (wariant mapy „3") | 20 tur |
| **Wielka wojna (4 graczy)** | 1 Człowiek + 3 AI (Normalny) | `k=5` z `n=8` lub eliminacja | 25 tur |
| **Hot-Seat (3–4 graczy)** | Wszyscy Człowiek, opcjonalnie boty uzupełniające | tryb łączony | do wyboru |

Preset ładuje odpowiedni **wariant mapy** (`variants["3"]` lub `variants["4"]`), a więc pozycje startowe i aktywne prowincje kluczowe.

### 2.2. Ustawienia szczegółowe
1. **Liczba graczy:** `3` lub `4`.
2. **Sloty frakcji:** nazwa/kolor/herb, pozycja startowa, typ: **Człowiek** lub **AI** (`Łatwy` / `Normalny` / `Trudny`).
3. **Zwycięstwo:** `Eliminacja`, `Kontrola k z n`, `Łączony` (domyślny); próg `k` ograniczony do zakresu `2…n` aktywnego wariantu mapy.
4. **Limit tur:** `15`, `20`, `25`, `Bez limitu`.
5. **Opcje hot-seat:** `hideOrders` (kurtyna), tryb bitew PvE (A/B).
6. **Seed:** pole opcjonalne (powtarzalność partii, debug).
7. **Zapamiętywanie:** klucz `strategy_v1_last_setup`.

---

## 3. Architektura bota (`Scoring / Utility AI`)

Bot używa **tych samych funkcji walidacji i wykonania rozkazów** co gracz, więc nie łamie reguł. Planuje wyłącznie na podstawie `planningSnapshot` (ignoruje cudze `plannedOrders`). Całość jest **deterministyczna dla danego seeda**; losowy szum poziomu `Łatwy` pochodzi z osobnego strumienia `aiRngState`.

### 3.1. Pipeline planowania
1. **`BoardEvaluation`:**
   * zagrożenie własnych prowincji (sąsiednie silniejsze armie, wg `battleEstimator`),
   * cele: kluczowe prowincje neutralne i wrogie, słabo bronione,
   * zapotrzebowanie na jednostki wobec armii sąsiadów (trójkąt Piechota–Kawaleria–Strzelcy),
   * **ocena zagrożenia liderem:** frakcja bliska progu `k` lub z największym `wynikiem siły` dostaje wagę „do powstrzymania". Bot nie skupia się wyłącznie na człowieku i nie ignoruje lidera.
2. **Wymiana 2:1:** gdy brakuje ścianki potrzebnej do akcji o wysokim wyniku (np. `COMMAND` do ataku na kluczową prowincję), bot wymienia dwie kości o najniższej przydatności. Respektuje limit `maxExchangesPerTurn` i zakaz łańcuchowania.
3. **`CandidateScorer`:** dla każdej kości generuje legalne rozkazy i nadaje im punkty.
   * Kandydaci ruchu to **szablony podziału armii:** cała armia, połowa, wszystko oprócz garnizonu (bez eksplozji kombinatorycznej `unitsToMove`).
4. **Wybór:** zachłannie najwyżej punktowane rozkazy do wyczerpania kości lub opłacalnych ruchów, z uwzględnieniem zasobów **na początek tury**.

### 3.2. Tabela wag (kolejność priorytetów)

| Akcja | Priorytet |
|---|---|
| Obrona zagrożonej prowincji kluczowej | bardzo wysoki |
| Zajęcie pustej lub słabo bronionej prowincji kluczowej | wysoki |
| Powstrzymanie lidera bliskiego progu zwycięstwa | wysoki |
| Rekrutacja kontr-jednostek lub Dowódcy przy nadwyżce zasobów | średni/wysoki |
| `DEVELOP_PROVINCE` na bezpiecznym zapleczu | średni |
| Atak bez przewagi na ufortyfikowany teren (wg estymatora) | silna kara |

### 3.3. Combat AI
* **Przydział kości:** optymalny (maksymalizacja oczekiwanych trafień z uwzględnieniem progów, terenu i `6 = pewne trafienie`).
* **Przerzuty:** na nietrafione kości, zaczynając od tych o najwyższej szansie poprawy.
* Bot w bitwie używa tej samej ścieżki decyzji (`BATTLE_DECISION`) co człowiek, dzięki czemu stan jest spójny.

### 3.4. Profile trudności (`AIDifficultyProfile`)

| Parametr | Łatwy | Normalny | Trudny |
|---|---|---|---|
| Szum punktowy (wybór 2./3. opcji) | tak | nie | nie |
| Wymiana 2:1 | rzadko | gdy brakuje kluczowej ścianki | zawsze, gdy zyskowna |
| Dobór kontr-jednostek | nie | tak | aktywnie, wg armii na granicy |
| Użycie przerzutów | część | pełne | pełne, optymalne |
| Margines sił przed atakiem na teren obronny | brak | bezpieczny | wg `battleEstimator` (unika ataków bez przewagi) |
| Dowódca | bez priorytetu | w armii uderzeniowej | zawsze w głównej armii |
| Reakcja na lidera | słaba | średnia | pełna |

---

## 4. Ekran zwycięstwa (`VictoryScreen`)

Po wykryciu rozstrzygnięcia przez `victoryEvaluator` stan przechodzi w `GAME_OVER`.

* **Zwycięzca/zwycięzcy:** nazwa, herb/kolor i spełniony warunek, np. *„Kontrola 4 z 6 kluczowych prowincji w turze 14"*.
* **Remis:** osobny wariant ekranu (*„Remis: ostatnie frakcje wyeliminowane jednocześnie"* lub *„Zwycięstwo współdzielone"*) z informacją, który tie-breaker zadecydował.
* **Tabela frakcji:** prowincje (w tym kluczowe), `wynik siły`, stoczone/wygrane bitwy, zasoby.
* **Tie-breakery:** pokazana kolejność (liczba kluczowych → łączna liczba prowincji → wynik siły → inicjatywa).
* **Przyciski:** `Przejrzyj mapę i dziennik tury`, `Nowa partia (te same ustawienia)`, `Wróć do konfiguratora`.

---

## 5. Testy etapu
* Testy jednostkowe `BoardEvaluation` i `CandidateScorer` na przygotowanych scenariuszach (obrona kluczowej, zajęcie pustej kluczowej, unikanie samobójczego ataku).
* Test determinizmu: ten sam seed + ustawienia = ta sama partia z botami.
* Test, że bot nigdy nie generuje nielegalnego rozkazu (ta sama walidacja co człowiek) w 500+ partiach symulowanych.
* Test lidera: bot atakuje frakcję bliską progu, nawet gdy człowiek jest słabszy.
* Testy konfiguratora: poprawne ładowanie wariantów mapy, zakres `k`, zapis i odczyt `last_setup`.
* Testy `VictoryScreen` dla zwycięstwa, remisu i zwycięstwa współdzielonego.

---

## 6. Checklist

* **3.1** — Konfigurator, presety, wybór wariantu mapy, `last_setup`.
* **3.2** — `boardEvaluator` (zagrożenia, cele, zapotrzebowanie, **zagrożenie liderem**).
* **3.3** — `aiPlanner` (szablony ruchu, wymiana 2:1, scoring) i `aiCombat`.
* **3.4** — Profile trudności i osobny strumień PRNG dla szumu.
* **3.5** — Ekran zwycięstwa z wariantami remisu, tabelą i tie-breakerami.
* **3.6** — Tryb podglądu po końcu gry (mapa + dziennik) i restart.
