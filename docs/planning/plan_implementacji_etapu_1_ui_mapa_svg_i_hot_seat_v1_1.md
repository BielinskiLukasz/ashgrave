# Plan implementacji — Etap 1: Interfejs, mapa SVG i tryb hot-seat (v1.1)

## 1. Cel Etapu 1
Zbudowanie warstwy wizualnej i interakcyjnej na **gotowym silniku z Etapu 0**. Po Etapie 1 można rozegrać pełną partię lokalną **hot-seat** (ludzie + `randomLegalBot` jako wypełniacze) z zapisem w `localStorage`.

**Zmiany względem v1:**
* Etap podzielony na **1A** (szkielet i mapa) i **1B** (planowanie, hot-seat, persystencja), bo był przeładowany.
* Bitwy są tu **auto-rozstrzygane z logiem** (`battleMode: "AUTO"`). Interaktywny Modal Bitwy przenosi się do Etapu 2.
* Bot Utility AI nie jest wymagany (Etap 3). Wystarcza `randomLegalBot`.
* Liczba graczy: **3–4**. Klucze `localStorage` zgodne z decyzją D7.

---

## 2. Architektura UI

### 2.1. Zasady
* UI **nie zawiera logiki zasad**: odczytuje `GameState`, wysyła akcje do `advance`/walidatora, renderuje wynik.
* **Bezpieczeństwo:** wszystkie nazwy (frakcje, prowincje) renderowane przez `textContent`, nigdy `innerHTML`.
* **Dostępność od początku:** kolor frakcji nie jest jedynym nośnikiem informacji (herb/wzór), prowincje SVG mają `tabindex` i obsługę `Enter`/`Space`, hover ma odpowiednik w tapnięciu.
* Desktop-first, CSS Grid/Flexbox, klimat minimalistyczny dark fantasy.

### 2.2. Układ ekranu (4 strefy)
1. **Top Bar:** tura, faza, aktywny gracz i **kolejność inicjatywy bieżącej tury**, zasoby (z prognozą przychodu i utrzymania), przyciski `Zapisz/Wczytaj`, `Nowa gra`, `Zasady (skrót)`.
2. **Mapa SVG** (zoom i pan lub dopasowanie do okna).
3. **Prawy panel:** inspektor prowincji, lista zaplanowanych rozkazów z `Cofnij`, dziennik tury.
4. **Dolna tacka kości:** pula kości aktywnego gracza, przycisk wymiany 2:1 (z licznikiem `użyto X/2`), `Zakończ planowanie`.

---

## 3. Mapa SVG

`<svg viewBox="0 0 1200 800">` z warstwami:

| Warstwa | Zawartość |
|---|---|
| `#layer-edges` | Szlaki z grafu mapy, przeprawy/bagna linią przerywaną |
| `#layer-provinces` | `<g data-province-id>`: kształt, ikona terenu, znacznik prowincji kluczowej, **herb/wzór frakcji obok koloru** |
| `#layer-armies` | Znacznik armii: liczba oddziałów, ikona Dowódcy |
| `#layer-overlays` | Podświetlenia legalnych celów, strzałki zaplanowanych ruchów |

* Strzałki ruchów rozróżniają `MOVE` (ciągła) od `ATTACK` (przerywana z grotem).
* Strzałki **kolidujących ruchów `A<->B`** są wyróżnione (zapowiedź starcia granicznego).

---

## 4. Flow planowania (Kość → Cel)

1. Klik w kość → podświetlenie legalnych prowincji (wg ścianki: `MANEUVER`→`MOVE`, `COMMAND`→`ATTACK`, `RECRUIT`, `ECONOMY`, `JOKER`→wszystko).
2. Klik w cel:
   * **Ruch/Atak:** prowincja startowa → prowincja docelowa → podział oddziałów (domyślnie cała armia, suwaki). Przycisk szybkich szablonów: *cała armia*, *połowa*, *wszystko oprócz garnizonu*.
   * **Rekrutacja:** popover (Piechota/Kawaleria/Strzelcy/Dowódca, do `recruitBatchSize`) z podglądem kosztu.
   * **Ekonomia:** rozkaz dodawany od razu.
3. **Wymiana 2:1:** tryb wyboru 2 niewykorzystanych kości → wybór ścianki → powstaje kość z flagą `fromExchange`. Kość z wymiany **nie może** być ponownie wymieniona. Przy wyczerpanym limicie przycisk jest nieaktywny z tooltipem.
4. **Cofnij:** usuwa rozkaz, zwraca zasoby i kość. Dla kości z wymiany używany jest `undoStack` (kość wraca jako kość z wymiany).
5. **Podgląd szans:** przy planowaniu `ATTACK` UI pokazuje szacunek z `battleEstimator` (oczekiwane trafienia, przybliżona szansa wygranej).
6. Walidacja zasobów odnosi się do zasobów **na początek tury** (przychód z kroku 1 nie jest planowalny), co UI komunikuje w Top Barze.

---

## 5. Hot-seat

* **Kolejność planowania:** wg `initiativeOrder` bieżącej tury (rotacja pierwszego gracza co turę).
* **Opcja `hideOrders` (domyślnie wyłączona):** po włączeniu ekran kurtyny między graczami, rozkazy innych niewidoczne do końca planowania.
* **Boty** (`randomLegalBot` w Etapie 1) planują na podstawie `planningSnapshot`, a ich rozkazy generowane są w tle.
* **Rozstrzyganie:** gdy wszyscy zatwierdzą, UI woła `advance` w trybie `AUTO` i prezentuje kroki:
  1. Ekonomia i rekrutacja.
  2. Ruchy (animacja żetonów, oznaczenie starć granicznych i prowincji spornych).
  3. Bitwy (auto, z wpisami w logu).
  4. Utrzymanie i sprawdzenie zwycięstwa.
* Wynik zapisywany do dziennika zdarzeń (rozbudowa w Etapie 2).

---

## 6. Trwałość danych

* **Autosave:** klucz `strategy_v1_autosave` (koperta `{schemaVersion, savedAt, gameState}`), zapis po zmianie fazy, zatwierdzeniu planowania i zakończeniu rozstrzygania.
* **Sloty:** `strategy_v1_slots`.
* **Eksport/Import `.json`:** `save_tura_X.json`; import przechodzi przez walidację z `storage.ts`.
* **Rozmiar:** do `localStorage` trafiają tylko ostatnie logi tur (pełne przycinanie w Etapie 4).
* Moduł `storage.ts` jest z Etapu 0, Etap 1 tylko go podłącza.

---

## 7. Ekran startowy (minimalny)
Minimalny wybór: liczba graczy 3–4, człowiek/`randomLegalBot` na slot, tryb zwycięstwa domyślny (łączony). Pełny konfigurator, presety i `last_setup` w Etapie 3.

---

## 8. Checklist

### Etap 1A — szkielet i mapa
* **1.1** — Layout 4-strefowy i spięcie ze stanem z silnika.
* **1.2** — Renderer mapy SVG: 18 prowincji, szlaki, 5 ikon terenu, znaczniki kluczowych, herby, znaczniki armii.
* **1.3** — Inspektor prowincji, Top Bar, dostępność (tabindex, Enter/Space, tap).

### Etap 1B — planowanie, hot-seat, persystencja
* **1.4** — Tacka kości, podświetlanie legalnych celów, formularze ruchu/rekrutacji, wymiana 2:1, stos cofania.
* **1.5** — Pętla hot-seat z rotacją inicjatywy, `hideOrders`, boty z `planningSnapshot`.
* **1.6** — Wywołanie `advance` (AUTO), dziennik zdarzeń (podstawowy), animacja ruchów.
* **1.7** — Persystencja: autosave, sloty, eksport/import, minimalny ekran startowy.

### Kryterium ukończenia
Pełna partia 3–4 frakcji (ludzie + `randomLegalBot`) od startu do zwycięstwa lub limitu tur bez błędów, z działającym zapisem i wznowieniem po odświeżeniu.
