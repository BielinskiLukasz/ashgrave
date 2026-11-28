# Plan implementacji — Etap 2: Interaktywna walka, Dziennik tury i podgląd starć (v1.1)

## 1. Cel Etapu 2
Silnik rozstrzygania tury, walka i raporty istnieją już z Etapu 0, a UI auto-bitew z Etapu 1. Etap 2 dodaje **interaktywną warstwę bitewną** oraz **czytelny dziennik tury**, aby gracze widzieli, skąd wzięły się wyniki.

Zakres:
* Modal Bitwy (Tryb A i Tryb B) podpięty do stanu `AWAITING_BATTLE_DECISION`.
* Dziennik tury i Battle Inspector.
* Estymator szans w UI.
* Mechanizmy ograniczające tedium wielu bitew.

---

## 2. Rozstrzyganie tury — przypomnienie (reguły w `dokladne_reguly_gry_v1_1.md`)

| Krok | Zawartość |
|---|---|
| 1 | Przychody → `DEVELOP_PROVINCE` → `RECRUIT_UNITS` |
| 2 | Ruchy jednoczesne, starcia graniczne `A<->B`, scalanie armii |
| 3 | Bitwy: najpierw graniczne, potem w prowincjach spornych; wielostronne wg **inicjatywy** |
| 4 | Utrzymanie → właściciele → eliminacje → zwycięstwo → nowa tura |

Zmiana względem v1: kolejność pojedynków w starciach wielostronnych jest **deterministyczna wg inicjatywy**, a nie losowa. Log pokazuje, kto z kim walczył i dlaczego w tej kolejności.

---

## 3. Przepływ decyzji bitewnej (maszyna stanów)

```
RESOLVING (krok 3)
   │ silnik tworzy pendingBattle i rzuca kośćmi
   ▼
AWAITING_BATTLE_DECISION
   │ BATTLE_DECISION od strony A (przydział, przerzuty, confirm)
   │ BATTLE_DECISION od strony B (lub auto dla bota)
   ▼
jednoczesne rozliczenie → raport → następna bitwa lub krok 4
```

| Typ bitwy | Zachowanie |
|---|---|
| **PvP** | Zawsze Tryb A. Obie strony decydują kolejno przy jawnych kościach (otwarty stół) |
| **PvE** | Przełącznik: **Tryb A** (podgląd i korekta) lub **Tryb B** (auto-rozstrzygnięcie z logiem) |
| **Bot vs bot** | Zawsze auto (`autoResolveBattle`) |

* Domyślne ustawienie PvE: Tryb A dla bitew w prowincjach kluczowych lub o dużej stawce, Tryb B dla pozostałych (zmienialne w ustawieniach).
* **„Auto-rozstrzygnij pozostałe"**: przycisk w modalu, który kończy wszystkie nierozstrzygnięte bitwy tej tury trybem auto (optymalny przydział). Ogranicza tedium przy 3+ ludziach.
* Bitwy PvP są obowiązkowe (nie zamyka się ich przez `Esc`), ale „auto-rozstrzygnij pozostałe" wymaga zgody obu stron.

---

## 4. Modal Bitwy (Tryb A)

### 4.1. Zawartość
1. **Nagłówek:** prowincja, ikona terenu, **dodatek do progu atakujących** (np. `Góry: próg atakujących +2`), typ bitwy (`PROVINCE_BATTLE` / `BORDER_CLASH` / `MULTI_STAGE`) i numer pojedynku w sekwencji.
2. **Kolumny stron:** jednostki według kategorii (Piechota, Kawaleria, Strzelcy, Dowódca) oraz kości k6 (limit `maxBattleDice = 10`, nadmiarowe jednostki oznaczone jako „bez kości").
3. **Przydział kości:** domyślnie optymalny, kość oznaczona `TRAFIENIE [5+]` lub `PEWNE TRAFIENIE [6]` z uwzględnieniem terenu.
4. **Interakcje:**
   * zmiana celu kości (klik kość → klik kategoria; wynik trafienia przeliczany na żywo),
   * **przerzut Dowódcy:** `Użyj przerzutu (pozostało: X)`, zaznaczenie nietrafionych kości, jeden przerzut = jedna kość; licznik uwzględnia bonus `COMMAND`,
   * podgląd oczekiwanych strat z `battleEstimator`.
5. **Zatwierdzenie:** obie strony potwierdzają, trafienia wchodzą **jednocześnie**.

### 4.2. Ekran wyniku bitwy
* Straty obu stron (w tym trafienia, które przepadły ponad liczbę jednostek).
* **Zwycięzca** (więcej żywych jednostek, remis dla obrońcy) i **ruch po bitwie**: zajęcie prowincji, odwrót przegranego z podaniem celu odwrotu lub informacją o zagładzie.
* Dla starcia granicznego: informacja, kto idzie dalej do prowincji docelowej.

---

## 5. Dziennik tury i Battle Inspector

### 5.1. Struktura `TurnLogEntry`

| Sekcja | Zawartość |
|---|---|
| `ECONOMY_RECRUIT` | Przychody, rekrutacje, rozwój prowincji, rozkazy pominięte jako nielegalne |
| `MOVEMENT` | Przemarsze, wykryte starcia graniczne, prowincje sporne, zajęcia pustych prowincji |
| `COMBAT` | Szczegóły każdej bitwy (patrz raport poniżej) |
| `UPKEEP` | Koszty, redukcje deficytu z uzasadnieniem reguły, eliminacje, sprawdzenie zwycięstwa, rzut nowej puli |

### 5.2. Widok
* Przełącznik: **wszystkie zdarzenia / tylko bitwy**.
* Kliknięcie wpisu podświetla powiązaną prowincję na mapie.
* **Przycinanie:** pełne logi trzymane dla ostatnich `5` tur, starsze kompresowane do `turnSummaries` (po jednej linii na bitwę). Zasady przycinania w Etapie 4.

### 5.3. `BattleReport` (przykład)
```json
{
  "battleId": "battle_t2_prov04",
  "turn": 2,
  "type": "PROVINCE_BATTLE",
  "locationId": "prov_04",
  "terrain": "FOREST",
  "terrainApplied": { "attackerThresholdShift": 1 },
  "sequence": { "index": 1, "of": 1, "initiativeOrder": ["faction_red", "faction_blue"] },
  "sides": {
    "attacker": {
      "factionId": "faction_red",
      "unitsBefore": { "INFANTRY": 3, "CAVALRY": 1, "COMMANDER": 1 },
      "rolls": [6, 4, 2, 1],
      "assignments": [
        { "dieIndex": 0, "target": "INFANTRY", "threshold": 6, "hit": true },
        { "dieIndex": 1, "target": "ARCHERS", "threshold": 5, "hit": false }
      ],
      "rerollsUsed": 1,
      "finalRolls": [6, 4, 5, 1],
      "hits": 2,
      "lostHits": 0,
      "casualties": { "INFANTRY": 1 },
      "unitsAfter": { "INFANTRY": 2, "CAVALRY": 1, "COMMANDER": 1 }
    },
    "defender": {
      "factionId": "faction_blue",
      "rolls": [5, 3, 2],
      "rerollsUsed": 0,
      "finalRolls": [5, 3, 2],
      "hits": 1,
      "lostHits": 0,
      "casualties": { "CAVALRY": 1 }
    }
  },
  "outcome": {
    "winnerFactionId": "faction_red",
    "reason": "MORE_SURVIVORS",
    "newOwnerFactionId": "faction_red",
    "retreat": { "factionId": "faction_blue", "toProvinceId": "prov_07" }
  }
}
```

---

## 6. Dodatkowe elementy UX bitwy
* **Estymator szans** (z silnika) widoczny już na etapie planowania ataku oraz w modalu.
* **Szybkie skróty:** `Enter` zatwierdza przydział, `R` aktywuje przerzut (dostępność klawiatury).
* Kolory trafień nie są jedynym wskaźnikiem (ikony `✓`/`✗` i etykiety).
* Animacja rzutów można wyłączyć w ustawieniach.

---

## 7. Testy etapu
* Test integracyjny maszyny stanów: `AWAITING_BATTLE_DECISION` → decyzja → rozliczenie dla PvP, PvE Tryb A i Tryb B.
* Testy UI przydziału: zmiana celu kości zmienia status trafienia zgodnie z matrycą i terenem.
* Testy logów: każdy krok generuje wpis, a raport zgadza się z końcowym stanem armii.
* Test „auto-rozstrzygnij pozostałe" daje ten sam wynik co ręczne zatwierdzenie optymalnych przydziałów (przy tym samym seedzie).

---

## 8. Checklist

* **2.1** — Podpięcie UI do stanu `AWAITING_BATTLE_DECISION` i akcji `BATTLE_DECISION`.
* **2.2** — Modal Bitwy Tryb A (przydział, przerzuty, estymator, jednoczesne rozliczenie) oraz Tryb B.
* **2.3** — Obsługa starć granicznych i wielostronnych w UI (sekwencja pojedynków wg inicjatywy).
* **2.4** — „Auto-rozstrzygnij pozostałe" i ustawienia domyślnego trybu PvE.
* **2.5** — Dziennik tury: sekcje, filtry, podświetlanie prowincji, `BattleReport`, kompresja do `turnSummaries`.
* **2.6** — Testy integracyjne i dostępność modalu.
