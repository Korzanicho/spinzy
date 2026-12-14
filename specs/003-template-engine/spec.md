# Feature Specification: Silnik szablonów i walidacja tagów

**Feature Branch**: `003-template-engine`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "roadmap 003" — etap 003 z `docs/sdd-roadmap.md`: rozwiązywanie
tagów `{gracz}`, `{losowy_gracz}`, `{losowy_gracz_2}`, `{nastepny_gracz}`, `{wszyscy}`,
`{timer:N}`, `{liczba_graczy}`, `{numer_rundy}`, `{sponsor}`; unikalność losowanych osób,
przypadki brzegowe (za mało graczy), walidacja nieznanych tagów. Czysta biblioteka,
współdzielona później przez panel (podgląd karty, import, MCP). Wynik — biblioteka z pełnym
pokryciem testami jednostkowymi.

**Źródła**: `docs/business_description.md` §2.1 (karta z treścią i wstawionym imieniem),
§2.2 (typy zadań), §2.3 (tekst zakończenia zadania trwałego), §2.4 (szablony i tagi, uwaga
lokalizacyjna), §3 moduł Treści (walidacja tagów, podgląd karty), §6 (ustalenie „płeć
i odmiana”); `docs/sdd-roadmap.md` etap 003; `specs/002-content-model/spec.md` (FR-013–FR-019,
FR-025–FR-028 — katalog tagów, pozycje bez odmiany, minimalna liczba graczy);
`.specify/memory/constitution.md` zasady I, II, III, V, VII, VIII.

## Clarifications

### Session 2026-12-14

- Q: Czy szablon może zawierać `{losowy_gracz_2}` bez `{losowy_gracz}`, i ilu graczy wtedy
  wymaga? → A: Nie — `{losowy_gracz_2}` wymaga `{losowy_gracz}` w tym samym zadaniu
  (w danej lokalizacji: treść, tekst alternatywny, zakończenie; inaczej problem
  walidacji); minimalna liczba graczy = liczba różnych tagów osób w zadaniu.
- Q: Jak silnik ma rozpoznawać „początek zdania” dla wielkiej litery w `{wszyscy}`? → A:
  Początek tekstu (po ewentualnych białych znakach) lub pozycja po `.`, `!`, `?` i co
  najmniej jednym białym znaku.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Karta z treścią, w której tagi zamieniono na imiona graczy (Priority: P1)

Gracze dodali swoje imiona, koło zatrzymało się na jednej osobie. Na karcie zadania
wyświetla się treść, w której wszystkie tagi osób (`{gracz}`, `{losowy_gracz}`,
`{losowy_gracz_2}`, `{nastepny_gracz}`) zostały zastąpione imionami konkretnych graczy —
każdy tag osoby wskazuje inną osobę, a wylosowane osoby są wybrane uczciwie.

**Why this priority**: To rdzeń gry z §2.1 („karta z treścią z wstawionym imieniem”). Bez
tego koło i pętla gry (005) nie mają czego wyświetlić; wszystkie pozostałe tagi są
dodatkami do tego przepływu.

**Independent Test**: Podając szablon zadania, listę graczy w kolejności, wylosowanego
gracza i źródło losowości, otrzymujemy gotowy tekst bez żadnych tagów, w którym każda
osoba jest jednym z graczy, a różne tagi osób wskazują różne osoby. Testowalne bez
interfejsu i bez reszty aplikacji.

**Acceptance Scenarios**:

1. **Given** gracze Ania, Bartek, Celina, Darek (w tej kolejności), wylosowana Ania i szablon
   „{gracz}, opowiedz o swojej najgorszej randce”, **When** treść zostaje rozwiązana,
   **Then** wynik to „Ania, opowiedz o swojej najgorszej randce”.
2. **Given** te same osoby, wylosowana Ania i szablon „{gracz}, wybierz: {losowy_gracz} czy
   {losowy_gracz_2}?”, **When** treść zostaje rozwiązana, **Then** oba wstawione imiona
   pochodzą spośród Bartka, Celiny i Darka i są różne.
3. **Given** wylosowany Bartek i szablon zawierający `{nastepny_gracz}`, **When** treść
   zostaje rozwiązana, **Then** w miejscu tagu pojawia się Celina (następna w kolejności);
   dla wylosowanego Darka — Ania (kolejność jest cykliczna).
4. **Given** szablon, w którym ten sam tag osoby występuje dwukrotnie, **When** treść zostaje
   rozwiązana, **Then** oba wystąpienia wskazują tę samą osobę.
5. **Given** szablon z `{losowy_gracz}` i to samo źródło losowości użyte dwukrotnie,
   **When** treść zostaje rozwiązana dwa razy, **Then** wynik jest identyczny
   (powtarzalność dla testów i podglądu).
6. **Given** szablon z `{losowy_gracz}` rozwiązywany wielokrotnie z różnymi wartościami
   losowymi, **When** zliczymy wybrane osoby, **Then** każdy uprawniony gracz jest
   wybierany z równym prawdopodobieństwem (w granicach tolerancji statystycznej).

---

### User Story 2 - Pozostałe tagi: wszyscy, timer, liczby i sponsor (Priority: P1)

Zadania dla wszystkich, zadania z timerem i zadania sponsorowane wyświetlają się
z poprawnie wstawionym słowem „wszyscy” w języku gry, czasem odliczania, liczbą graczy,
numerem rundy i nazwą partnera. Gra otrzymuje dodatkowo czas timera jako informację,
aby uruchomić odliczanie.

**Why this priority**: Wszystkie typy zadań z §2.2 muszą być grywalne w MVP (etapy 005,
006, 009); brak któregokolwiek tagu pozostawia na karcie surowe nawiasy.

**Independent Test**: Dla każdego tagu z katalogu (002, FR-025) istnieje przypadek, w którym
podany szablon i kontekst dają oczekiwany tekst oraz oczekiwane informacje dodatkowe
(czas timera), w języku polskim i angielskim.

**Acceptance Scenarios**:

1. **Given** język polski i szablon „{wszyscy} piją za gospodarza”, **When** treść zostaje
   rozwiązana, **Then** w miejscu tagu pojawia się słowo „wszyscy” z danych języka polskiego
   z wielką literą na początku zdania („Wszyscy piją za gospodarza”); dla angielskiego —
   odpowiednie słowo z danych angielskich („Everyone …”).
2. **Given** zadanie z timerem i szablon „{gracz} i {losowy_gracz}: komplementujcie się
   nawzajem. {timer:30}”,
   **When** treść zostaje rozwiązana, **Then** tag timera zostaje zastąpiony zlokalizowaną
   etykietą czasu z danych języka (np. „30 s”), a wynik zawiera osobną informację „timer:
   30 sekund”, którą gra wykorzystuje do odliczania.
3. **Given** 5 graczy, runda 7 i szablon „Runda {numer_rundy}. Liczba graczy:
   {liczba_graczy}”, **When** treść zostaje rozwiązana, **Then** wynik to „Runda 7. Liczba
   graczy: 5”.
4. **Given** zadanie sponsorowane z nazwą sponsora „Pizzeria X” i szablon zawierający
   „Sponsor: {sponsor}”, **When** treść zostaje rozwiązana, **Then** w miejscu tagu pojawia
   się „Pizzeria X”.
5. **Given** dodanie do danych nowego języka (np. niemieckiego) ze słowem dla `{wszyscy}`
   i etykietą czasu, **When** treść niemiecka zostaje rozwiązana, **Then** wynik używa tych
   danych bez żadnej zmiany silnika.

---

### User Story 3 - Bezpieczne zachowanie przy za małej liczbie graczy i błędnych szablonach (Priority: P1)

Gdy zadania nie da się poprawnie rozwiązać (za mało graczy, brak sponsora, nieznany lub
uszkodzony tag), silnik nigdy nie pokazuje graczom surowych nawiasów ani tej samej osoby
dwa razy — zwraca jednoznaczną informację „nie da się rozwiązać” z powodem, dzięki czemu
gra może pominąć zadanie, a autor treści wie, co poprawić.

**Why this priority**: Jedna karta z „{losowy_gracz_2}” lub „Ania i Ania: zamieńcie się miejscami” psuje
zaufanie do aplikacji. Etap 005 potrzebuje jasnej odpowiedzi, czy zadanie jest grywalne
dla danej ekipy.

**Independent Test**: Dla każdego przypadku brzegowego (za mało graczy dla zestawu tagów,
nieznany tag, błędna składnia, brak danych kontekstu) silnik zwraca wynik negatywny
z kodem powodu i nie zwraca żadnego tekstu do wyświetlenia.

**Acceptance Scenarios**:

1. **Given** 2 graczy i szablon z `{gracz}`, `{losowy_gracz}` i `{losowy_gracz_2}`, **When** sprawdzana jest
   grywalność, **Then** silnik odpowiada „wymaga co najmniej 3 graczy” bez losowania.
2. **Given** szablon z nieznanym tagiem `{gracz_x}`, **When** treść zostaje rozwiązana,
   **Then** wynik jest negatywny z powodem „nieznany tag”, nazwą tagu, jego pozycją
   w tekście i listą dozwolonych tagów.
3. **Given** szablon z niedomkniętym tagiem `{gracz` lub `{timer:abc}`, **When** treść
   zostaje rozwiązana, **Then** wynik jest negatywny z powodem „błędna składnia tagu”
   i pozycją w tekście.
4. **Given** szablon z `{sponsor}` w zadaniu bez nazwy sponsora, **When** treść zostaje
   rozwiązana, **Then** wynik jest negatywny z powodem „brak danych dla tagu”.
5. **Given** zadanie i liczba graczy, **When** gra pyta o minimalną liczbę graczy zadania,
   **Then** silnik zwraca tę samą wartość, którą wylicza walidator z etapu 002 (FR-019).

---

### User Story 4 - Spójne osoby w treści, tekście alternatywnym i zakończeniu zadania trwałego (Priority: P2)

Zadanie trwałe „{gracz}, od teraz przed napiciem machasz osobie: {losowy_gracz}” po kilku
rundach kończy się kartą „{gracz}, nie musisz już machać”. Osoby w tekście zakończenia
(i w tekście alternatywnym dla trybu kar alternatywnych) muszą być tymi samymi osobami,
które wskazała treść główna.

**Why this priority**: Wymagane przez zadania trwałe (006) i kary alternatywne (002,
FR-018), ale nie blokuje podstawowej rozgrywki z zadaniami pojedynczymi.

**Independent Test**: Rozwiązanie treści głównej zwraca przypisanie tagów do osób;
rozwiązanie tekstu zakończenia z tym przypisaniem daje te same imiona niezależnie od
źródła losowości.

**Acceptance Scenarios**:

1. **Given** rozwiązana treść główna, w której `{gracz}` = Ania i `{losowy_gracz}` = Darek,
   **When** później rozwiązywany jest tekst zakończenia zawierający `{gracz}`
   i `{losowy_gracz}` z zapisanym przypisaniem, **Then** wstawione są Ania i Darek.
2. **Given** przypisanie zapisane przy treści głównej i osoba z przypisania nie jest już na
   liście graczy, **When** rozwiązywany jest tekst zakończenia, **Then** wynik jest
   negatywny z powodem „osoba z przypisania nie uczestniczy w grze” (decyzję o wygaszeniu
   podejmuje etap 006).
3. **Given** zadanie z tekstem alternatywnym, **When** gra rozwiązuje tekst alternatywny
   zamiast głównego, **Then** obowiązują te same reguły tagów i unikalności osób.

---

### User Story 5 - Podgląd karty i walidacja w panelu oraz narzędziach treści (Priority: P3)

Autor treści (administrator lub agent AI przez panel, import lub MCP) widzi podgląd karty
z przykładowymi imionami i listę problemów z tagami w szablonie — z tymi samymi wynikami,
które zobaczą gracze w aplikacji.

**Why this priority**: Panel (015), import (016) i MCP (017) powstaną w fazie 2; teraz
wystarczy, że silnik jest niezależny od aplikacji mobilnej i daje te same wyniki w każdym
miejscu użycia.

**Independent Test**: Silnik uruchomiony poza aplikacją mobilną (np. w narzędziu wiersza
poleceń lub teście) dla tych samych danych wejściowych i tej samej wartości losowej daje
wynik identyczny jak w aplikacji.

**Acceptance Scenarios**:

1. **Given** szablon i lista przykładowych imion, **When** autor żąda podglądu, **Then**
   otrzymuje rozwiązany tekst oraz informację o czasie timera, jeśli występuje.
2. **Given** szablon z kilkoma problemami (nieznany tag i błędna składnia), **When** autor
   żąda walidacji, **Then** otrzymuje wszystkie problemy naraz, każdy z kodem, pozycją
   i komunikatem zrozumiałym dla człowieka i agenta AI.

---

### Edge Cases

- Za mało graczy na zestaw tagów osób w szablonie (licząc `{gracz}`, `{nastepny_gracz}`,
  `{losowy_gracz}`, `{losowy_gracz_2}` jako różne osoby): wynik negatywny „za mało graczy”
  z wymaganą liczbą; silnik nigdy nie dubluje osoby.
- 2 graczy i szablon z `{gracz}` i `{nastepny_gracz}`: dozwolone — następny gracz jest
  drugą osobą. 2 graczy i szablon z `{gracz}`, `{nastepny_gracz}` i `{losowy_gracz}`:
  za mało graczy (wymagane 3).
- `{losowy_gracz_2}` bez `{losowy_gracz}` w żadnym tekście tej samej lokalizacji zadania
  (treść, tekst alternatywny, zakończenie): problem walidacji „niespójny zestaw tagów”
  z nazwą brakującego tagu. Przy rozwiązaniu pojedynczego tekstu bez przypisania
  `{losowy_gracz}`: wynik negatywny; tekst zakończenia z samym `{losowy_gracz_2}` jest
  poprawny, gdy przypisanie z treści głównej zawiera `{losowy_gracz}` (FR-009).
- `{losowy_gracz}` z `{nastepny_gracz}` w jednym szablonie: osoba losowa jest wybierana
  spośród graczy innych niż `{gracz}` i `{nastepny_gracz}`.
- Zadanie „dla wszystkich” (bez wylosowanego gracza) z tagiem `{nastepny_gracz}` lub
  `{losowy_gracz}`: następny gracz liczony jest względem gracza, który ma bieżącą turę
  (dostarcza go gra); osoby losowe wybierane są spośród wszystkich graczy z wykluczeniem
  innych już wskazanych osób.
- `{gracz}` w zadaniu „dla wszystkich”: wynik negatywny „tag niedozwolony w kontekście”
  (spójnie z 002).
- Wylosowany gracz spoza listy graczy lub pusta lista graczy: wynik negatywny „nieprawidłowy
  kontekst gry”.
- Imię gracza zawierające nawiasy klamrowe, np. „{gracz}” lub „Ola {VIP}”: imię jest
  wstawiane dosłownie i nigdy nie jest ponownie interpretowane jako tag.
- Imiona zduplikowane (dwóch „Kubów”): silnik rozróżnia graczy po tożsamości, nie po
  imieniu — dwie różne osoby o tym samym imieniu mogą pojawić się w jednej karcie.
- Imiona z emoji, znakami diakrytycznymi lub pismem od prawej do lewej: wstawiane bez zmian.
- Tag `{wszyscy}` na początku zdania (początek tekstu lub po `.`/`!`/`?` i białym znaku,
  FR-006): pierwsza litera wstawionego słowa jest wielka, jeśli
  język ma rozróżnienie wielkości liter; w środku zdania — forma z danych bez zmian.
- Tag `{timer:N}` z N spoza zakresu 5–300 lub więcej niż jeden tag timera: wynik negatywny
  (spójnie z 002, FR-014).
- Brak w danych języka słowa dla `{wszyscy}` lub etykiety czasu dla języka treści: wynik
  negatywny „brak danych językowych” zamiast tekstu z innego języka.
- Szablon bez żadnych tagów: wynik równy szablonowi.
- Nawiasy klamrowe niebędące tagiem (np. pojedynczy „{” w tekście): traktowane jako błędna
  składnia tagu — treść nie może zawierać nawiasów klamrowych poza tagami (spójnie z 002).
- Numer rundy 0, ujemny lub niecałkowity: wynik negatywny „nieprawidłowy kontekst gry”.
  Liczba graczy nie jest osobną daną wejściową — zawsze wynosi długość listy graczy,
  więc nie może być z nią niezgodna.
- Dane języka dla tagów innego języka niż język treści (np. treść polska, dane angielskie):
  wynik negatywny „brak danych językowych” — silnik nie wstawia słów z innego języka.

## Requirements *(mandatory)*

### Functional Requirements

**Rozwiązywanie tagów**

- **FR-001**: Silnik MUSI zamieniać szablon treści zadania (treść główną, tekst
  alternatywny lub tekst zakończenia zadania trwałego) na tekst do wyświetlenia, w którym
  każdy tag z katalogu (002, FR-025) jest zastąpiony wartością, albo zwracać wynik
  negatywny — nigdy tekst zawierający tag lub jego fragment.
- **FR-002**: Dane wejściowe rozwiązania to: szablon, język treści, adresat zadania
  (pojedyncze / dla wszystkich), opcjonalna nazwa sponsora, lista graczy w kolejności gry
  (każdy z tożsamością i imieniem), wylosowany gracz (dla zadań pojedynczych), gracz
  z bieżącą turą (dla zadań dla wszystkich), numer rundy, źródło losowości oraz opcjonalne
  wcześniejsze przypisanie osób (FR-009).
- **FR-003**: `{gracz}` MUSI być zastąpiony imieniem wylosowanego gracza.
- **FR-004**: `{nastepny_gracz}` MUSI być zastąpiony imieniem gracza następnego w kolejności
  po wylosowanym graczu (dla zadań dla wszystkich — po graczu z bieżącą turą); kolejność
  jest cykliczna (po ostatnim następuje pierwszy).
- **FR-005**: `{losowy_gracz}` i `{losowy_gracz_2}` MUSZĄ być zastąpione imionami graczy
  wybranych losowo, z równym prawdopodobieństwem, spośród graczy niewskazanych przez inne
  tagi osób w tym samym szablonie. Wszystkie tagi osób w jednym szablonie MUSZĄ wskazywać
  różne osoby; wielokrotne wystąpienie tego samego tagu wskazuje tę samą osobę.
- **FR-006**: `{wszyscy}` MUSI być zastąpiony słowem „wszyscy” pobranym z danych języka
  treści (forma podstawowa, zgodnie z 002, FR-028); na początku zdania z wielką pierwszą
  literą, jeśli język rozróżnia wielkość liter. Początek zdania to początek tekstu (po
  ewentualnych białych znakach) lub pozycja po `.`, `!` albo `?` i co najmniej jednym
  białym znaku; w każdym innym miejscu (np. po `:`, `…` bez spacji, nowej linii bez
  poprzedzającego `.`/`!`/`?`) słowo jest wstawiane w formie z danych bez zmian.
- **FR-007**: `{timer:N}` MUSI być zastąpiony zlokalizowaną etykietą czasu z danych języka
  (np. „30 s”), a wynik MUSI zawierać czas timera N w sekundach jako osobną informację dla
  gry.
- **FR-008**: `{liczba_graczy}` MUSI być zastąpiony liczbą graczy na liście, `{numer_rundy}`
  — numerem bieżącej rundy (liczone od 1), `{sponsor}` — nazwą sponsora zadania.
- **FR-009**: Wynik rozwiązania MUSI zawierać przypisanie tagów osób do tożsamości graczy.
  Rozwiązanie z podanym wcześniejszym przypisaniem MUSI użyć tych samych osób dla tagów
  obecnych w przypisaniu (tekst zakończenia, tekst alternatywny), a nowe osoby losować tylko
  dla tagów spoza przypisania, z zachowaniem unikalności (FR-005).
- **FR-010**: Wartości wstawiane (imiona, nazwa sponsora, słowa z danych języka) MUSZĄ być
  wstawiane dosłownie i NIE MOGĄ być ponownie interpretowane jako tagi.
- **FR-011**: Dla tych samych danych wejściowych i tego samego źródła losowości wynik MUSI
  być identyczny (deterministyczny) — niezależnie od miejsca użycia (aplikacja, panel,
  import, MCP, testy).

**Grywalność i przypadki brzegowe**

- **FR-012**: Silnik MUSI udostępniać sprawdzenie, czy zadanie jest grywalne dla danej
  liczby graczy i adresata, bez losowania; minimalna liczba graczy MUSI być równa wartości
  wyliczanej w 002 (FR-019) z tych samych reguł katalogu tagów (jedno źródło reguł).
  Minimalna liczba graczy to liczba różnych tagów osób we wszystkich tekstach zadania
  (treść, tekst alternatywny, zakończenie), maksimum po lokalizacjach, nie mniej niż
  minimum gry. Ta reguła zastępuje obecne wyliczanie w pakiecie 002 (maksimum z wymaganej liczby
  graczy pojedynczego tagu), aby walidator i silnik pozostały zgodne — np. `{gracz}`,
  `{nastepny_gracz}` i `{losowy_gracz}` razem wymagają 3 graczy. `{losowy_gracz_2}` jest
  dozwolony wyłącznie razem z `{losowy_gracz}` w tym samym zadaniu (w danej lokalizacji),
  więc reguła liczby różnych tagów osób nie wymaga osobnego minimum dla pojedynczego tagu.
- **FR-013**: Gdy rozwiązanie jest niemożliwe, silnik MUSI zwrócić wynik negatywny z kodem
  powodu z zamkniętej listy (co najmniej: za mało graczy, nieznany tag, błędna składnia
  tagu, tag niedozwolony w kontekście, niespójny zestaw tagów, brak danych dla tagu, brak danych językowych,
  nieprawidłowy kontekst gry, osoba z przypisania nie uczestniczy w grze), szczegółami
  (nazwa tagu, pozycja w tekście, wymagana liczba graczy, dozwolone tagi) i komunikatem
  zrozumiałym dla człowieka i agenta AI.
- **FR-014**: Silnik NIE MOŻE zwracać częściowo rozwiązanego tekstu przy wyniku
  negatywnym ani zastępować brakujących danych wartościami domyślnymi lub treścią z innego
  języka.

**Walidacja szablonów**

- **FR-015**: Silnik MUSI udostępniać walidację szablonu bez danych gry, zwracającą
  wszystkie problemy naraz: nieznane tagi, błędną składnię (z pozycją), tagi niedozwolone
  dla adresata i typu zadania, `{losowy_gracz_2}` bez `{losowy_gracz}` oraz tag timera
  spoza zakresu lub zduplikowany.
- **FR-016**: Rozpoznawanie tagów (składnia, katalog, parametry, dozwolone konteksty)
  MUSI pochodzić z jednego źródła współdzielonego z walidatorem treści z etapu 002 —
  walidator i silnik NIE MOGĄ dawać sprzecznych ocen tego samego szablonu.

**Język i niezależność**

- **FR-017**: Słowo dla `{wszyscy}` i format etykiety czasu MUSZĄ być danymi per język;
  dodanie języka NIE MOŻE wymagać zmiany silnika (konstytucja, zasada V).
- **FR-018**: Silnik MUSI być niezależny od interfejsu, sieci i trwałego zapisu — działa
  offline i jest używalny przez aplikację mobilną oraz przyszły panel, import i serwer MCP
  bez modyfikacji.
- **FR-019**: Silnik NIE MOŻE przechowywać ani przesyłać imion graczy; operuje wyłącznie
  na danych przekazanych w wywołaniu (konstytucja, zasada VII).

**Jakość**

- **FR-020**: Każdy tag, każdy kod powodu wyniku negatywnego i każdy przypadek brzegowy
  z tej specyfikacji MUSI mieć test jednostkowy opisujący zachowanie w języku domeny,
  w tym przypadki w języku polskim i angielskim.

### Key Entities

- **Szablon (Template)**: tekst treści zadania z tagami, wraz z kodem języka treści i kontekstem
  zadania (adresat, typ, nazwa sponsora); pochodzi z modelu treści 002.
- **Kontekst gry (Game context)**: lista graczy w kolejności (tożsamość, imię), wylosowany
  gracz lub gracz z bieżącą turą, numer rundy.
- **Dane języka dla tagów (Tag language data)**: per język — kod języka, słowo dla
  `{wszyscy}`, format etykiety czasu; rozróżnianie wielkości liter wynika z reguł
  wielkości liter dla kodu języka (nie jest osobnym polem).
- **Przypisanie osób (Person binding)**: odwzorowanie tagów osób na tożsamości graczy,
  zwracane z rozwiązania i przekazywane do kolejnych rozwiązań tego samego zadania.
- **Wynik rozwiązania (Resolution result)**: pozytywny — tekst, przypisanie osób, opcjonalny
  czas timera; negatywny — lista problemów (kod powodu, szczegóły, pozycja, komunikat).
- **Problem szablonu (Template issue)**: kod z zamkniętej listy, pozycja w tekście,
  szczegóły i komunikat; wspólny format dla walidacji i wyników negatywnych.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% tagów z katalogu 002 i 100% przypadków brzegowych z tej specyfikacji ma
  przechodzący test jednostkowy, w tym w języku polskim i angielskim; pokrycie logiki
  silnika testami wynosi 100% gałęzi decyzyjnych.
- **SC-002**: W 100 000 rozwiązań losowych szablonów z maksymalnym zestawem tagów osób dla
  ekip od 2 do 20 graczy żadna karta nie zawiera tagu, fragmentu tagu ani tej samej osoby
  pod dwoma różnymi tagami.
- **SC-003**: Rozkład wyboru osób losowych nie odbiega od równomiernego o więcej niż 2 punkty
  procentowe na gracza w próbie 100 000 rozwiązań.
- **SC-004**: Rozwiązanie jednej karty jest dla gracza natychmiastowe — poniżej 10 ms na
  urządzeniu ze średniej-niskiej półki, a rozwiązanie wszystkich zadań przykładowego
  zestawu 002 trwa poniżej 1 s.
- **SC-005**: Dla wszystkich zadań z przykładowego zestawu 002 walidacja szablonu przez
  silnik i walidator 002 daje te same oceny (0 rozbieżności).
- **SC-006**: Dodanie nowego języka (słowo „wszyscy”, etykieta czasu) wymaga zmian wyłącznie
  w danych — 0 zmienionych plików silnika.
- **SC-007**: Agent AI otrzymujący wyłącznie komunikaty o problemach szablonu naprawia co
  najmniej 90% problemów w pierwszej próbie (spójnie z 002, SC-003).

## Assumptions

- Etap 002 dostarcza katalog tagów, reguły kontekstu i wyliczania minimalnej liczby graczy
  oraz składnię tagów (pakiet `packages/content-model`, zmergowany w PR #2); ten etap je
  konsumuje i nie definiuje ponownie. Jedyną zmianą w 002 jest reguła minimalnej liczby
  graczy (FR-012), poprawiana w tym samym wspólnym źródle.
- `{timer:N}` jest zastępowany zlokalizowaną etykietą czasu (np. „30 s”) zamiast usuwania,
  aby tekst karty przekazywał czas także bez widocznego odliczania (dostępność, czytniki
  ekranu); samo odliczanie i dźwięk końca należą do etapu 006.
- `{nastepny_gracz}` oznacza gracza następnego po wylosowanym (lub po graczu z bieżącą turą
  w zadaniu dla wszystkich) w kolejności listy graczy; sposób wyznaczania tury należy do
  etapu 005.
- Wszystkie tagi osób w jednym szablonie wskazują różne osoby; minimalna liczba graczy
  wynika z liczby różnych tagów osób w zadaniu (np. `{gracz}` + `{losowy_gracz}` +
  `{losowy_gracz_2}` → 3; reguła wspólna z 002 po zmianie z FR-012).
- Losowość jest wstrzykiwana z zewnątrz (dla powtarzalności testów i podglądu); unikanie
  powtórzeń między kolejnymi kartami i sprawiedliwość koła należą do etapu 005.
- Odmiana imion i form rodzajowych jest poza zakresem (ustalenie §6, 002 FR-028); silnik
  wstawia formy podstawowe, a poprawność pozycji tagów zapewniają wytyczne redakcyjne 002.
- Walidacja imion graczy (puste, długość, duplikaty) należy do etapu 004; silnik przyjmuje
  imiona jako dane i rozróżnia graczy po tożsamości.
- Wygaszanie zadań trwałych po usunięciu gracza, limit 3 aktywnych zadań i kolejka kart
  zakończenia należą do etapu 006; silnik jedynie zgłasza, że osoba z przypisania nie
  uczestniczy w grze.
- Liczby (`{liczba_graczy}`, `{numer_rundy}`) wstawiane są jako zwykłe cyfry bez separatorów
  — wartości są małe, a pozycje bez uzgodnienia gwarantuje 002 (FR-028).
- Lokalizacja kodu biblioteki w repozytorium (współdzielony pakiet dla aplikacji z 001
  i przyszłego panelu) jest ustalana w `/speckit-plan`; kod używa angielskich nazw
  domenowych (zasada I), specyfikacja — polskich dla czytelności.
