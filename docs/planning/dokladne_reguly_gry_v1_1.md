# Dokładne reguły gry — wersja v1.1

Dokument opisuje szczegółowe zasady rozgrywki dla **v1.1**: tryby **hot-seat** oraz **gracze + boty AI**, **3–4 frakcje** na mapie 18 prowincji, aplikacja webowa na **GitHub Pages**.
Wersja 1.1 domyka luki wykryte w review (wynik bitwy, teren, remisy, kolejność ruchów, inicjatywa). Rzeczy odłożone na później są oznaczone jako *Po v1*.

> **Liczby w tabelach to wartości startowe** (trzymane w `gameConfig`). Mają być stroione symulacjami od Etapu 0, nie „na oko".

---

## 1. Pojęcia i inicjatywa

| Pojęcie | Definicja |
|---|---|
| **Frakcja aktywna** | Frakcja, która nie została wyeliminowana |
| **Kolejność inicjatywy** | Lista aktywnych frakcji. W turze `t` pierwszy jest gracz o indeksie `(t-1) mod N` (N = liczba aktywnych frakcji), kolejni wg stałej kolejności siedzenia. Rotacja zmienia pierwszeństwo co turę |
| **Prowincja neutralna** | Bez właściciela, **bez garnizonu** |
| **Prowincja kluczowa** | Wyłącznie flaga `isKeyProvince` w danych mapy. Teren `FORTRESS` **sam z siebie nie czyni** prowincji kluczową |
| **Prowincja sporna** | Prowincja, w której po ruchach znajdują się armie co najmniej dwóch frakcji |

Inicjatywa służy do: kolejności planowania w hot-seat, kolejności pojedynków w starciach wielostronnych, tie-breakerów zwycięstwa.

---

## 2. Kości rozkazów

### 2.1. Ścianki

| Ścianka | Waga na k6 | Dozwolone rozkazy |
|---|---|---|
| `MANEUVER` (Manewr) | ×2 | `MOVE` |
| `RECRUIT` (Rekrutacja) | ×1 | `RECRUIT_UNITS` |
| `ECONOMY` (Ekonomia) | ×1 | `DEVELOP_PROVINCE` |
| `COMMAND` (Dowodzenie) | ×1 | `ATTACK` + bonus przerzutu Dowódcy (pkt 5.4) |
| `JOKER` (Korona) | ×1 | dowolny rozkaz |

* **`MOVE`** — wejście do prowincji własnej lub neutralnej/wrogiej **bez armii wroga** i **bez** zmiany właściciela siłą (wejście do pustej cudzej prowincji także jest `ATTACK`, patrz niżej).
* **`ATTACK`** — wejście do prowincji **wrogiej (własność innej frakcji)** lub zajętej przez wrogą armię.
* Wejście do **pustej prowincji neutralnej** (`MOVE`) zdobywa ją bez bitwy.
* Wejście do **pustej prowincji wroga** (`ATTACK`) przejmuje ją bez bitwy.

> *Do strojenia (symulacja):* jeśli `ATTACK` (tylko `COMMAND` + `JOKER`) okaże się zbyt rzadki i gra się zatnie, `gameConfig.attackFaces` pozwala dopuścić także `MANEUVER`.

### 2.2. Wielkość puli

```
K          = liczba kontrolowanych prowincji kluczowych
bonus      = floor( max(0, K - 1) / 2 )
liczba_kości = min( baseOrderDice + bonus, maxOrderDice )
```

* Wartości startowe: `baseOrderDice = 4`, `maxOrderDice = 5` (niski sufit ogranicza efekt kuli śnieżnej lidera).
* Frakcja wyeliminowana nie rzuca kośćmi.

### 2.3. Wymiana 2:1
* Gracz może wymienić **2 niewykorzystane kości** na **1 kość o wybranej ściance** (wynik wymiany jest już „użyteczną" kością).
* **Zakaz łańcuchowania:** kość powstała z wymiany **nie może** być ponownie wymieniona w tej turze.
* **Limit:** maks. `maxExchangesPerTurn = 2` wymiany na turę.
* Cofnięcie rozkazu zużywającego kość z wymiany przywraca tę kość (nie rozbija jej z powrotem na 2). Dlatego UI i silnik utrzymują **stos cofania** (`undoStack`).

---

## 3. Struktura tury

### 3.1. Faza planowania
* Każda frakcja przypisuje kości do rozkazów.
* **Boty AI planują wyłącznie na podstawie migawki stanu z początku tury** (`planningSnapshot`) i **ignorują cudze `plannedOrders`**. Dzięki temu kolejność planowania nie daje botom przewagi informacyjnej.
* **Hot-seat:** ludzie planują kolejno wg inicjatywy bieżącej tury (rotacja pierwszego gracza). Opcja `hideOrders` (domyślnie `false`) włącza ekran kurtyny: rozkazy innych graczy są ukryte do końca planowania.
* **Walidacja zasobów** w planowaniu liczy się od zasobów na **początek tury** (bez przychodu z kroku 1) minus koszty wcześniej zakolejkowanych rozkazów.

### 3.2. Faza rozstrzygnięcia — kroki

| Krok | Nazwa | Zawartość |
|---|---|---|
| 1 | Ekonomia i rekrutacja | Przychody → `DEVELOP_PROVINCE` → `RECRUIT_UNITS` |
| 2 | Ruchy | Wszystkie `MOVE`/`ATTACK` jednocześnie, wykrycie starć granicznych, scalanie armii |
| 3 | Bitwy | Starcia graniczne, potem bitwy w prowincjach spornych |
| 4 | Utrzymanie i zwycięstwo | Utrzymanie → aktualizacja właścicieli → eliminacje → sprawdzenie zwycięstwa → nowa tura i rzut kośćmi (tylko aktywne frakcje, tylko jeśli gra trwa) |

### 3.3. Szczegóły ruchu (krok 2)
* Ruchy są **jednoczesne** i liczone względem pozycji **po kroku 1** (zrekrutowane jednostki mogą ruszyć).
* **Ruchy łańcuchowe** (`A→B` i `B→C` tej samej frakcji) są dozwolone: jednostki opuszczające B nie biorą udziału w obronie B.
* **Ruchy cykliczne** (`A→B`, `B→C`, `C→A`) są dozwolone.
* **Starcie graniczne:** gdy armie dwóch wrogich frakcji zamieniają się miejscami (`A→B` oraz `B→A`), zamiast minięcia następuje starcie graniczne (pkt 5.6).
* Po ruchach wojska tej samej frakcji w jednej prowincji **scalają się** w jedną armię.
* **Wejście kilku frakcji do pustej prowincji** (neutralnej lub opuszczonej) czyni ją sporną.

---

## 4. Ekonomia i zasoby

### 4.1. Zasoby i przychody
* Trzy zasoby: **Złoto**, **Ludzie**, **Zasoby**.
* Przychód z prowincji = `production` prowincji (zależne od `developmentLevel`), pobierany w kroku 1.
* Start frakcji: `10 / 8 / 8` (Złoto / Ludzie / Zasoby).

### 4.2. Koszty rekrutacji (wartości startowe)

| Jednostka | Złoto | Ludzie | Zasoby | Wartość siły (tie-breaker) |
|---|---|---|---|---|
| Piechota | 2 | 1 | 1 | 2 |
| Kawaleria | 4 | 1 | 2 | 3 |
| Strzelcy | 3 | 1 | 1 | 2 |
| Dowódca | 6 | 2 | 2 | 4 |

* Jeden rozkaz `RECRUIT_UNITS` rekrutuje do `recruitBatchSize = 2` jednostek w **jednej kontrolowanej prowincji**, w której nie ma wrogiej armii.
* Limit Dowódców: `maxCommandersPerFaction = 2`.
* **`DEVELOP_PROVINCE`:** koszt `3 Złota`, podnosi `developmentLevel` o 1 (maks. 3); każdy poziom daje `+1` do jednego wybranego zasobu prowincji.

### 4.3. Utrzymanie (krok 4)
Koszt na turę, sumowany na poziomie frakcji i **zaokrąglany w górę**:

| Jednostka | Złoto | Zasoby |
|---|---|---|
| Piechota | 0 | 0,5 |
| Strzelcy | 0 | 0,5 |
| Kawaleria | 0,5 | 1 |
| Dowódca | 1 | 1 |

**Deficyt:** jeśli frakcji brakuje złota lub zasobów, silnik usuwa po jednej jednostce, aż koszt będzie opłacalny. Reguła wyboru (deterministyczna, bez ginięcia całej Piechoty):
1. usuwana jest jednostka **najliczniejszego typu** w całej frakcji (remis typów: kolejność Piechota → Strzelcy → Kawaleria),
2. **Dowódca ginie ostatni**,
3. jednostki usuwa się z armii **najdalszej od frontu** (armii bez sąsiedztwa z wrogą prowincją; dalszy remis: armia o najniższym `id`).

Każde usunięcie trafia do `turnLogs`. Zasoby nigdy nie schodzą poniżej zera.

---

## 5. Walka na kościach

### 5.1. Pula kości
* **1 jednostka bojowa (Piechota, Kawaleria, Strzelcy) = 1 kość k6.**
* **Dowódca nie rzuca kością** — daje przerzuty (pkt 5.4) i liczy się jako jednostka przy ocenie wyniku.
* **Limit puli:** `maxBattleDice = 10` kości na stronę (przy większej armii rzuca się 10, a reszta jednostek służy jako „mięso" przyjmujące straty). To ogranicza dominację *doom stacków*.

### 5.2. Matryca progów trafienia (kość trafia, gdy wynik ≥ próg)

| Atakujący ↓ / Cel → | Piechota | Kawaleria | Strzelcy |
|---|---|---|---|
| **Piechota** | 5 | 6 | 4 |
| **Kawaleria** | 4 | 5 | 6 |
| **Strzelcy** | 5 | 4 | 6 |

**Zasada żelazna:** wynik **`6` trafia zawsze**, niezależnie od matrycy i terenu.

### 5.3. Teren (modyfikuje progi **atakującego**)
Obrońca używa progów z matrycy bez zmian. Atakujący dostaje **dodatek do progu** (próg nigdy nie przekracza `6`).

| Teren | Dodatek do progu atakujących | Dodatkowe |
|---|---|---|
| `PLAINS` | 0 | — |
| `FOREST` | +1 | — |
| `MOUNTAINS` | +2 | — |
| `SWAMP` | +1 | Kawaleria atakująca trafia **tylko na 6** |
| `FORTRESS` | +2 | Kawaleria atakująca ma dodatkowe +1 (efektywnie tylko `6`) |

Przykład: Piechota atakuje Strzelców w Lesie → próg `4+1 = 5`.

### 5.4. Przerzuty Dowódcy
* Każdy Dowódca w armii daje `1` przerzut na bitwę, łącznie maks. `rerollCap = 3`.
* Armia atakująca przez rozkaz `COMMAND` z Dowódcą w składzie dostaje `+1` przerzut (wciąż w ramach sufitu).
* Przerzut: wybiera się **dowolne kości nietrafione** (po przydziale) i rzuca nimi ponownie, **jeden przerzut = jedna kość**. Wynik końcowy zastępuje poprzedni.

### 5.5. Przebieg bitwy (jedna runda, jednoczesne straty)
1. Obie strony rzucają pulami kości.
2. **Przydział:** każda kość jest przypisana do kategorii celu przeciwnika (Piechota/Kawaleria/Strzelcy). Boty i tryb auto używają optymalnego przydziału; gracz może zmienić przydział w modalu (Etap 2).
3. **Przerzuty Dowódcy** (pkt 5.4), potem ponowna ocena trafień.
4. **Trafienia obu stron liczone jednocześnie.**
5. **Przydział strat:** każde trafienie w kategorię usuwa 1 jednostkę tej kategorii. Trafienia **ponad liczbę jednostek** w kategorii **przepadają** (nie przelewają się). **Dowódca jest celem wyłącznie wtedy, gdy armia nie ma już żadnej jednostki bojowej**: wtedy każde trafienie zabija 1 Dowódcę. Dopóki istnieje choć jedna jednostka bojowa, Dowódca jest bezpieczny.
6. **Wynik:** zwycięża strona z **większą liczbą żywych jednostek po stratach** (Dowódca liczy się jako 1).

### 5.6. Rezultat bitwy

| Sytuacja | Skutek |
|---|---|
| **Zwycięzca = obrońca** | Utrzymuje prowincję. Przegrany atakujący **cofa się do prowincji źródłowej** |
| **Zwycięzca = atakujący** | Zajmuje prowincję. Przegrany obrońca **cofa się do sąsiedniej prowincji własnej bez wrogiej armii** (wybór: najbliższa prowincja kluczowa, potem najniższy `id`). Brak takiej prowincji = pozostali **giną** |
| **Remis (równa liczba żywych)** | Obrońca utrzymuje prowincję, atakujący się cofa |
| **Obopólna zagłada** | Prowincja zostaje przy dotychczasowym właścicielu (neutralna zostaje neutralna) |
| **Atakujący cofa się do prowincji źródłowej, która została zajęta przez wroga** | Ginie |

Armia, która się cofnęła, nie walczy już w tej turze.

### 5.7. Starcie graniczne (`A→B` i `B→A`)
* Teren: **zawsze jak `PLAINS`**, bez bonusów dla żadnej strony. Obie strony są „atakującymi".
* **Zwycięzca** idzie dalej do prowincji docelowej (jeśli są tam wrogie siły, wchodzi w kolejną bitwę z poranioną armią, bez regeneracji). **Przegrany** cofa się do swojej prowincji źródłowej.
* **Remis lub zagłada:** obie strony wracają do prowincji źródłowych (zagłada: nic się nie dzieje).

### 5.8. Starcia wielostronne (3+ frakcji w jednej prowincji)
Kolejność **deterministyczna wg inicjatywy** (zastępuje losowanie z wersji v1; rotacja inicjatywy zapewnia sprawiedliwość):
1. Jeśli w prowincji jest **obrońca** (właściciel z armią): najpierw atakujący walczą **między sobą** w kolejności inicjatywy (teren jak `PLAINS`, bez bonusów), zwycięzca każdego pojedynku walczy z następnym.
2. Ostatni stojący atakujący walczy z obrońcą **na terenie prowincji** (pkt 5.3).
3. Jeśli obrońcy nie ma (prowincja neutralna lub opuszczona): wszyscy walczą w opisanej kolejności jak w pkt 1, bez bonusu terenu; zwycięzca zajmuje prowincję.
4. Ranni zwycięzcy walczą dalej **bez regeneracji**.

### 5.9. Estymator bitwy
Wspólny moduł `battleEstimator` liczy oczekiwane trafienia i szansę wygranej. Używają go: **bot AI (poziom Trudny)** oraz **UI** (podgląd szans przy planowaniu ataku).

*Po v1:* wielorundowe starcia, wybór wycofania w trakcie, różne typy kości jednostek.

---

## 6. Warunki zwycięstwa

Przed partią gracze wybierają tryb:

| Tryb | Warunek |
|---|---|
| **Eliminacja** | Pozostaje jedna aktywna frakcja |
| **Kontrola kluczowych** | Frakcja kontroluje `≥ k` z `n` prowincji kluczowych (konfigurowalne) |
| **Łączony (domyślny)** | Pierwszy spełniony z dwóch powyższych |

* Opcjonalny **limit tur** (np. 15 / 20 / 25 / bez limitu).
* Frakcja jest **wyeliminowana**, gdy nie kontroluje żadnej prowincji i nie ma żadnej armii.

### 6.1. Sprawdzanie i remisy
Sprawdzanie na końcu kroku 4, **po** utrzymaniu, aktualizacji właścicieli i eliminacjach.

1. **Eliminacja:** zostaje jedna aktywna frakcja → wygrywa. Jeśli **ostatnie dwie (lub więcej) frakcje** zostały wyeliminowane w tej samej turze → **remis całej partii** (wynik „Remis").
2. **Próg `k`:** wygrywa frakcja z najwyższą liczbą kluczowych prowincji ≥ k. Remis: **kolejno** (a) większa łączna liczba prowincji, (b) wyższy **wynik siły** (pkt 6.2), (c) wyższa pozycja w inicjatywie następnej tury.
3. **Limit tur:** po ostatniej turze wygrywa frakcja z największą liczbą kluczowych prowincji; remisy jak w pkt 2.
4. Jeśli remis nie zostanie rozstrzygnięty po pkt 2(c) w trybie limitu, **zwycięstwo współdzielone** (komunikat o remisie na ekranie końcowym).

### 6.2. Wynik siły
```
wynikSiły = suma(wartość siły wszystkich jednostek) + floor( (złoto + ludzie + zasoby) / 3 )
```

---

## 7. Przypadki brzegowe (skrót)

| Sytuacja | Reguła |
|---|---|
| Armia wchodzi do prowincji, z której wrogie wojska właśnie wyszły | Prowincja pusta: zajmuje bez bitwy |
| Frakcja traci jedyną armię, ale ma prowincję | Nie jest wyeliminowana |
| Rozkaz stał się nielegalny w trakcie rozstrzygania (np. prowincja przejęta) | Pomijany z wpisem w logu, kość uznana za zużytą |
| Pula kości frakcji wyeliminowanej | Nie jest rzucana |
| Ruch częściowy (`unitsToMove` ⊂ armia) | Reszta zostaje jako garnizon |
