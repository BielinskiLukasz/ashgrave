# Plan implementacji — Etap 0: Kompletny silnik, dane, storage i symulacja (v1.1)

## 1. Cel i założenia

* **Cel:** w pełni działający, przetestowany **silnik gry bez UI**, obejmujący całą pętlę dla 3–4 frakcji: rozkazy, ekonomię, ruchy, **walkę**, utrzymanie, **warunki zwycięstwa**, zapis stanu oraz **headless runner symulacji**.
* **Niezależność od frontendu:** czyste funkcje na serializowalnych strukturach JSON, bez DOM.
* **Stack:** TypeScript + Vite + Vitest.
* **Hosting:** statyczny (GitHub Pages), zero backendu.
* **Zmiana względem v1:** do Etapu 0 trafiają rzeczy, które wcześniej były rozproszone w Etapach 2–4: pełna walka (tryb auto), `victoryEvaluator`, koperta wersji zapisu, `randomLegalBot` i runner symulacji. Dzięki temu UI (Etapy 1–2) buduje się na gotowym i przetestowanym silniku, a balans jest sprawdzany od początku.

---

## 2. Definicje bazowe (pełne reguły: `dokladne_reguly_gry_v1_1.md`)

### 2.1. Jednostki
`INFANTRY`, `CAVALRY`, `ARCHERS` (jednostki bojowe, 1 kość każda) oraz `COMMANDER` (bez kości, przerzuty, ginie ostatni).

### 2.2. Matryca progów (`gameConfig.hitThresholds`)

| Atakujący ↓ / Cel → | INFANTRY | CAVALRY | ARCHERS |
|---|---|---|---|
| **INFANTRY** | 5 | 6 | 4 |
| **CAVALRY** | 4 | 5 | 6 |
| **ARCHERS** | 5 | 4 | 6 |

**`6` trafia zawsze.**

### 2.3. Teren (`gameConfig.terrain`): dodatek do progu atakującego

| Teren | `attackerThresholdShift` | Dodatkowe |
|---|---|---|
| `PLAINS` | 0 | — |
| `FOREST` | +1 | — |
| `MOUNTAINS` | +2 | — |
| `SWAMP` | +1 | `cavalryHitsOnlyOnSix: true` |
| `FORTRESS` | +2 | `cavalryExtraShift: 1` |

### 2.4. Kości rozkazów
* Ścianki: `MANEUVER`×2, `RECRUIT`, `ECONOMY`, `COMMAND`, `JOKER`.
* Dozwolone rozkazy: `MANEUVER`→`MOVE`; `COMMAND`→`ATTACK` (+1 przerzut Dowódcy); `RECRUIT`→`RECRUIT_UNITS`; `ECONOMY`→`DEVELOP_PROVINCE`; `JOKER`→dowolny.
* Pula: `min(baseOrderDice + floor(max(0, K-1)/2), maxOrderDice)`, start `4`, sufit `5`.
* Wymiana 2:1: bez łańcuchowania, maks. `2` na turę, stos cofania.

### 2.5. Stałe startowe w `gameConfig`

| Klucz | Wartość startowa |
|---|---|
| `startResources` | `{gold:10, people:8, supplies:8}` |
| `recruitCost` | INF `2/1/1`, CAV `4/1/2`, ARC `3/1/1`, CMD `6/2/2` |
| `recruitBatchSize` | `2` |
| `maxCommandersPerFaction` | `2` |
| `developCost` | `3` złota, maks. poziom `3` |
| `upkeep` | INF/ARC `0,5` zasobu; CAV `0,5` złota + `1` zasobu; CMD `1` złota + `1` zasobu (suma zaokrąglana w górę) |
| `maxBattleDice` | `10` |
| `rerollCap` | `3` |
| `maxExchangesPerTurn` | `2` |
| `attackFaces` | `["COMMAND","JOKER"]` |
| `hideOrders` | `false` |

---

## 3. Struktury danych

### 3.1. Koperta zapisu (od Etapu 0)
```json
{
  "schemaVersion": "1.0.0",
  "savedAt": "2026-11-22T22:15:00.000Z",
  "gameState": { }
}
```

### 3.2. `GameState`
```json
{
  "gameId": "uuid-v4",
  "turn": 1,
  "phase": "PLANNING",
  "resolveStep": null,
  "pendingBattle": null,
  "initiativeOrder": ["faction_red", "faction_blue", "faction_green"],
  "seed": 123456789,
  "rngState": 987654321,
  "aiRngState": 555555555,
  "config": {
    "victoryMode": "COMBINED",
    "keyProvincesRequired": 4,
    "keyProvincesTotal": 6,
    "turnLimit": 20,
    "baseOrderDice": 4,
    "maxOrderDice": 5,
    "hideOrders": false
  },
  "map": { "id": "realm_of_ashes_18", "name": "Kraina Popiołów", "provinces": {} },
  "factions": {},
  "armies": {},
  "plannedOrders": {},
  "planningSnapshot": null,
  "turnLogs": [],
  "turnSummaries": [],
  "winnerFactionIds": [],
  "result": null
}
```
* `phase`: `PLANNING` | `RESOLVING` | `AWAITING_BATTLE_DECISION` | `GAME_OVER`.
* `winnerFactionIds` jest tablicą (obsługa remisu i zwycięstwa współdzielonego). `result`: `WIN` | `DRAW`.
* `planningSnapshot`: kopia stanu na początek tury, używana przez boty.

### 3.3. `Province`
```json
{
  "id": "prov_01",
  "name": "Żelazna Brama",
  "terrain": "FORTRESS",
  "isKeyProvince": true,
  "ownerFactionId": "faction_red",
  "neighbors": ["prov_02", "prov_03", "prov_05"],
  "production": { "gold": 3, "people": 2, "supplies": 2 },
  "developmentLevel": 1,
  "position": { "x": 240, "y": 180 }
}
```

### 3.4. `Faction`
```json
{
  "id": "faction_red",
  "name": "Zakon Popiołu",
  "controller": "HUMAN",
  "aiLevel": null,
  "isEliminated": false,
  "resources": { "gold": 10, "people": 8, "supplies": 8 },
  "orderDicePool": [
    { "id": "die_1", "face": "MANEUVER", "used": false, "fromExchange": false }
  ],
  "exchangesUsed": 0
}
```

### 3.5. `Army`
```json
{
  "id": "army_01",
  "factionId": "faction_red",
  "provinceId": "prov_01",
  "units": { "INFANTRY": 3, "CAVALRY": 1, "ARCHERS": 2, "COMMANDER": 1 }
}
```

### 3.6. `PlannedOrder`
```json
{
  "id": "order_01",
  "factionId": "faction_red",
  "type": "ATTACK",
  "consumedDiceIds": ["die_3"],
  "payload": {
    "armyId": "army_01",
    "fromProvinceId": "prov_01",
    "toProvinceId": "prov_02",
    "unitsToMove": { "INFANTRY": 2, "CAVALRY": 1, "ARCHERS": 1, "COMMANDER": 1 }
  }
}
```
Typy: `DEVELOP_PROVINCE`, `RECRUIT_UNITS`, `MOVE`, `ATTACK`, `CONVERT_DICE`.

### 3.7. `PendingBattle` i `BattleDecision`
```json
{
  "pendingBattle": {
    "battleId": "battle_t2_prov04",
    "type": "PROVINCE_BATTLE",
    "locationId": "prov_04",
    "terrain": "FOREST",
    "attacker": { "factionId": "faction_red", "rolls": [6,4,2,1], "assignments": [], "rerollsLeft": 1 },
    "defender": { "factionId": "faction_blue", "rolls": [5,3,2], "assignments": [], "rerollsLeft": 0 },
    "confirmed": { "faction_red": false, "faction_blue": false }
  }
}
```
```json
{
  "type": "BATTLE_DECISION",
  "factionId": "faction_red",
  "assignments": [{ "dieIndex": 0, "target": "INFANTRY" }],
  "rerollDieIndices": [3],
  "confirm": true
}
```

### 3.8. Mapa i warianty (`maps/map_18_provinces.json`)
```json
{
  "id": "realm_of_ashes_18",
  "provinces": [],
  "variants": {
    "3": {
      "startingPositions": { "slot_1": ["prov_01","prov_02","prov_03","prov_04"] },
      "activeKeyProvinceIds": ["prov_01","prov_05","prov_07","prov_09","prov_12","prov_15"],
      "defaultK": 4,
      "defaultN": 6
    },
    "4": {
      "startingPositions": { "slot_1": ["prov_01","prov_02","prov_03"] },
      "activeKeyProvinceIds": ["prov_01","prov_05","prov_07","prov_09","prov_12","prov_15","prov_16","prov_18"],
      "defaultK": 5,
      "defaultN": 8
    }
  }
}
```
* 3 graczy: po 4 prowincje startowe (12) + 6 neutralnych. 4 graczy: po 3 (12) + 6 neutralnych.
* Prowincje kluczowe poza `activeKeyProvinceIds` w danym wariancie traktowane jak zwykłe.
* Start armii: stolica frakcji `3 INF, 1 CAV, 2 ARC, 1 CMD`, pozostałe prowincje startowe `1 INF`.
* Wszystkie 5 typów terenu obecne na mapie. Symetria graczy sprawdzana testem (suma produkcji i odległości do kluczowych w granicach tolerancji).

---

## 4. Architektura modułów (`src/engine/`)

| Moduł | Odpowiedzialność |
|---|---|
| `rng.ts` | PRNG z ziarnem. **Dwa strumienie:** `rngState` (gra) i `aiRngState` (szum botów) |
| `constants.ts` / `gameConfig.ts` | Typy, koszty, utrzymanie, matryca, teren, progi kości |
| `dice.ts` | Rozmiar puli (wzór z pkt 2.4), rzut ścianek, wymiana 2:1 z ograniczeniami |
| `validation.ts` | Legalność rozkazów (własność, sąsiedztwo, zasoby względem początku tury, ścianki, limity) |
| `battleEstimator.ts` | Oczekiwane trafienia i szansa wygranej (używane przez UI i bota) |
| `combat.ts` | Pula kości, przydział (auto-optymalny + ręczny), przerzuty, jednoczesne straty, wynik i odwrót |
| `turnResolver.ts` | Maszyna stanów `advance(state, input?)` (pkt 5) |
| `victory.ts` | `victoryEvaluator`: eliminacja, próg k/n, limit tur, remisy i tie-breakery |
| `storage.ts` | `localStorage` + koperta wersji + eksport/import + walidacja podstawowa |
| `bots/randomLegalBot.ts` | Bot losujący wyłącznie legalne rozkazy |
| `sim/runner.ts` | Headless runner partii i zbieranie metryk |
| `maps/map_18_provinces.json` | Mapa z wariantami 3/4 graczy |

---

## 5. Maszyna stanów silnika

```
PLANNING ──(wszyscy zatwierdzili)──► RESOLVING[step 1..4]
RESOLVING step 3 ──(bitwa wymaga decyzji)──► AWAITING_BATTLE_DECISION
AWAITING_BATTLE_DECISION ──(BATTLE_DECISION potwierdzone)──► RESOLVING step 3
RESOLVING step 4 ──(zwycięzca)──► GAME_OVER
RESOLVING step 4 ──(brak zwycięzcy)──► PLANNING (tura+1)
```
* `advance(state)` bez `input` rozstrzyga do najbliższego punktu decyzji lub do końca tury.
* **Tryb auto:** konfiguracja `battleMode: "AUTO"` (boty i Tryb B) sama podejmuje decyzje bitwy optymalnym przydziałem. UI w Etapie 2 przerywa ją dla człowieka.
* `advance` nie mutuje wejścia i jest deterministyczne dla danego `seed`/`rngState`.

### Krok 4 — kolejność
1. Utrzymanie i redukcja przy deficycie.
2. Aktualizacja właścicieli prowincji.
3. Eliminacje frakcji.
4. `victoryEvaluator`.
5. Jeśli brak zwycięzcy: `turn++`, aktualizacja `initiativeOrder` (rotacja), rzut kości **tylko aktywnym frakcjom**, zapis `planningSnapshot`.

---

## 6. Przypadki brzegowe do pokrycia testami

* Ruchy łańcuchowe i cykliczne; wejście do prowincji opuszczanej przez wroga.
* Starcie graniczne `A<->B` (teren jak `PLAINS`), remis i zagłada w starciu granicznym.
* Wejście 2+ frakcji do pustej neutralnej prowincji (pojedynki wg inicjatywy).
* Starcie wielostronne z obrońcą i bez obrońcy; ranni bez regeneracji.
* Odwrót: brak miejsca do odwrotu (zagłada), cel odwrotu zajęty.
* Deficyt utrzymania z regułą najliczniejszego typu i ostatnim Dowódcą.
* Dowódca ginie tylko, gdy zabraknie jednostek bojowych.
* Trafienia ponad liczbę jednostek w kategorii przepadają.
* Wymiana 2:1: brak łańcuchowania, limit na turę, cofnięcie rozkazu z kością z wymiany.
* Jednoczesna eliminacja ostatnich frakcji → remis.
* Limit tur z remisem → tie-breakery → zwycięstwo współdzielone.

---

## 7. Plan testów

1. **Jednostkowe:** RNG, dice, walidacja, combat (matryca, `6` zawsze, teren, przerzuty, straty, wynik), victory.
2. **Niezmienniki** (sprawdzane po każdym `advance` w symulacji): zasoby ≥ 0; jednostki ≥ 0; maks. jedna armia frakcji na prowincję po scaleniu; właściciel prowincji istnieje lub `null`; `turn` rośnie; `phase` zgodna z maszyną stanów.
3. **Replay „złotych seedów":** zapisany seed + sekwencja decyzji daje identyczny końcowy `GameState`.
4. **Symulacja headless:** minimum 200 partii `randomLegalBot` (3 i 4 graczy) bez wyjątków i zawieszeń.

---

## 8. Metryki balansu zbierane od Etapu 0

| Metryka | Cel |
|---|---|
| Średnia długość partii | `12–20` tur (docelowo na Etapie 4 z Utility AI; w Etapie 0 poziom orientacyjny) |
| Odsetek partii kończonych limitem tur | niski |
| Ataki na turę na frakcję | > 0,5, brak patu |
| Odsetek zwycięstw wg pozycji startowej | w granicach rozsądnej symetrii |
| Martwe tury ekonomii (brak zasobów na jakąkolwiek rekrutację) | rzadkie |
| Dominacja typu jednostek w składach końcowych | brak jednego dominującego |

Wyniki trafiają do `docs/balance_report_stage0.md`.

---

## 9. Kryteria ukończenia (Definition of Done)

1. Pełny schemat `GameState` z kopertą zapisu i mapa 18 prowincji z wariantami 3/4 graczy.
2. Wszystkie moduły silnika przechodzą testy z pkt 7, w tym niezmienniki i replay.
3. `advance` obsługuje pełną turę, w tym tryb decyzji bitwy (`AWAITING_BATTLE_DECISION`) i tryb auto.
4. Oba warunki zwycięstwa, remisy i tie-breakery działają zgodnie z regułami v1.1.
5. Zapis/odczyt `localStorage` oraz eksport/import `.json` działają z walidacją wersji.
6. Runner symulacji uruchamia kilkaset partii bez błędów, raport balansu istnieje.

---

## 10. Checklist implementacyjna

* **0.1** — Konfiguracja repo: TS + Vite + Vitest, struktura `src/engine/`.
* **0.2** — `gameConfig`, typy, `rng` (dwa strumienie).
* **0.3** — Mapa 18 prowincji z wariantami 3/4 i test symetrii.
* **0.4** — `dice` + `validation`.
* **0.5** — `combat` + `battleEstimator`.
* **0.6** — `turnResolver` jako maszyna stanów + `victory`.
* **0.7** — `storage` z kopertą wersji.
* **0.8** — `randomLegalBot`, runner symulacji i raport balansu.
