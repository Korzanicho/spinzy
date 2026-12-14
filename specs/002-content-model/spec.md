# Feature Specification: Model treści i lokalizacji

**Feature Branch**: `korzanicho-002-content-model`

**Created**: 2026-12-14

**Status**: Draft

**Input**: User description: "roadmap 002" — etap 002 z `docs/sdd-roadmap.md`: wersjonowany
schemat kategorii, paczek, zadań i ich wersji językowych (typy: pojedyncze, dla wszystkich,
z timerem, trwałe, sponsorowane; flagi: 18+, intensywność, kary alternatywne; parametry zadań
trwałych; stabilne ID; pochodzenie; status), wytyczne pisania treści neutralnych rodzajowo,
jeden schemat dla aplikacji, API, importu i MCP; wynik — schemat, przykładowe dane i walidator
z testami.

**Źródła**: `docs/business_description.md` §2.2 (typy zadań), §2.3 (zadania trwałe), §2.4
(szablony i tagi, uwaga lokalizacyjna), §2.5 (języki, poziom ostrości, filtr 18+),
§3 moduły 1–4 (treści, workflow, paczki, języki), §3.1 (wspólny schemat pól, pochodzenie,
tłumaczenia maszynowe, bramki jakości), §4.5 (kary alternatywne, treści 18+, bezpieczeństwo,
warstwa publiczna), §6 (ustalenie „płeć i odmiana”, pytanie #6); `docs/sdd-roadmap.md`
etap 002; prototyp `design/lib/game-data.ts` (przykładowe kategorie i zadania PL/EN);
`.specify/memory/constitution.md` zasady I–III, V, VI, VIII.

## Clarifications

### Session 2026-12-14

- Q: W jakim zakresie identyfikatory paczek, kategorii i zadań muszą być unikalne przy
  łączeniu wielu zestawów treści? → A: Globalnie unikalne per typ elementu we wszystkich
  oficjalnych zestawach Spinzy; walidator sprawdza unikalność w jednym zestawie, a globalną
  unikalność weryfikuje bramka publikacji.
- Q: Czy model ma przechowywać numer rewizji każdego elementu treści? → A: Tak — każda
  paczka, kategoria i zadanie ma rosnący numer rewizji; pełna historia i cofanie należą
  do backendu (etapy 012/015).
- Q: Co, gdy zadanie ma wersję w języku, w którym jego kategoria lub paczka nie ma nazwy?
  → A: Dostępność dziedziczy się w dół — zadanie jest w tym języku niedostępne,
  a walidator zgłasza ostrzeżenie.
- Q: Czy zadanie trwałe może mieć adresata „dla wszystkich”? → A: Tak — zadanie trwałe
  może być pojedyncze albo dla wszystkich; wersja dla wszystkich nie jest przypisana
  do żadnego gracza.
- Q: Jak walidator ma dopasowywać słowa z listy zabronionych w nazwach i opisach paczek
  i kategorii? → A: Dokładne dopasowanie całych słów; lista per język zawiera wszystkie
  formy odmiany.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Opis kompletnego zestawu treści jednym schematem (Priority: P1)

Autor treści (agent AI lub redaktor) przygotowuje zestaw treści: paczki, kategorie i zadania
wszystkich typów (pojedyncze, dla wszystkich, z timerem, trwałe, sponsorowane) w wersji
polskiej i angielskiej. Każdy element ma stabilny identyfikator, flagi, pochodzenie i status.
Ten sam dokument może zostać wczytany przez aplikację (paczki wbudowane), backend, import
i serwer MCP bez konwersji.

**Why this priority**: Bez wspólnego modelu treści nie powstanie silnik szablonów (003),
wybór kategorii (004), treść wbudowana (009) ani backend (011–012). To najbardziej
blokujący element ścieżki krytycznej roadmapy.

**Independent Test**: Przygotować przykładowy zestaw treści zawierający po co najmniej
jednym zadaniu każdego typu i każdej flagi w PL i EN, sprawdzić, że jest zgodny ze schematem,
i że da się z niego odczytać wszystkie informacje opisane w §2.2–2.4 bez dodatkowych źródeł.

**Acceptance Scenarios**:

1. **Given** zestaw treści z paczką, kategorią i zadaniem pojedynczym w PL i EN, **When**
   zostanie sprawdzony względem schematu, **Then** jest uznany za poprawny.
2. **Given** zadanie trwałe, **When** autor określa jego zakończenie, **Then** może podać
   albo zakres liczby losowań (min–max, w tym wartość stałą min = max), albo czas trwania
   w minutach, oraz tekst zakończenia w każdej wersji językowej.
3. **Given** zadanie z timerem, **When** autor zapisuje treść, **Then** czas timera jest
   częścią treści (tag timera z liczbą sekund) i jest odczytywalny bez interpretacji
   wolnego tekstu.
4. **Given** zadanie sponsorowane, **When** autor je zapisuje, **Then** model wymaga
   wskazania nazwy sponsora wyświetlanej przy zadaniu i wyraźnego oznaczenia „Partner”.
5. **Given** dowolny element treści, **When** jest odczytywany, **Then** zawiera stabilny
   identyfikator, numer rewizji, pochodzenie (człowiek / AI / import), status workflow i wersję schematu
   zestawu, w którym się znajduje.

---

### User Story 2 - Walidacja treści z czytelnym raportem błędów (Priority: P1)

Agent AI (lub redaktor, import, CI) uruchamia walidator na zestawie treści. Walidator
akceptuje treści poprawne, a dla niepoprawnych zwraca pełną listę błędów, z których każdy
wskazuje miejsce (identyfikator elementu, język, pole), regułę i oczekiwaną wartość — tak,
by agent mógł naprawić treść bez czytania definicji schematu.

**Why this priority**: Konstytucja (VIII) zastępuje akceptację człowieka automatycznymi
bramkami; walidacja schematu jest pierwszą z nich i jest współdzielona przez aplikację,
import, MCP i CI paczek wbudowanych (009).

**Independent Test**: Uruchomić walidator na przykładowych danych poprawnych (wynik: brak
błędów) i na zestawie celowo błędnych przykładów, z których każdy łamie jedną regułę
(wynik: dokładnie oczekiwany błąd ze wskazaniem miejsca).

**Acceptance Scenarios**:

1. **Given** poprawny zestaw treści, **When** uruchomiony zostanie walidator, **Then**
   zwraca wynik „poprawny” i zero błędów.
2. **Given** zestaw z kilkoma różnymi błędami, **When** uruchomiony zostanie walidator,
   **Then** zwraca wszystkie błędy naraz (nie tylko pierwszy), każdy z identyfikatorem
   elementu, językiem (jeśli dotyczy), polem, nazwą reguły i czytelnym opisem.
3. **Given** zadanie zawierające tag spoza katalogu znanych tagów (np. `{gracz_x}`),
   **When** uruchomiony zostanie walidator, **Then** zgłasza błąd „nieznany tag” wraz
   z listą dozwolonych tagów.
4. **Given** zadanie, którego wersja EN ma inny zestaw tagów lub inny czas timera niż
   wersja PL, **When** uruchomiony zostanie walidator, **Then** zgłasza niespójność
   między wersjami językowymi.
5. **Given** dwa elementy o tym samym identyfikatorze lub zadanie wskazujące nieistniejącą
   kategorię, **When** uruchomiony zostanie walidator, **Then** zgłasza odpowiednio
   duplikat identyfikatora lub zerwane powiązanie.
6. **Given** zestaw zadeklarowany w nieobsługiwanej (nowszej głównej) wersji schematu,
   **When** uruchomiony zostanie walidator, **Then** odrzuca go z komunikatem o niezgodnej
   wersji, zamiast błędnie interpretować dane.
7. **Given** wynik walidacji, **When** odczytuje go program (agent, CI, import), **Then**
   jest dostępny w formie ustrukturyzowanej, a także jako czytelny tekst dla człowieka.

---

### User Story 3 - Dodanie nowego języka wyłącznie przez dane (Priority: P2)

Agent AI dodaje do zestawu treści trzeci język (np. niemiecki): deklaruje język, dopisuje
wersje językowe nazw kategorii, paczek i zadań. Nie zmienia schematu ani kodu walidatora.
Zadania bez wersji w danym języku nie są w nim dostępne, ale nie unieważniają zestawu.

**Why this priority**: Zasada V konstytucji i rynek „cała Europa” wymagają, by język był
danymi. Na MVP wystarczą PL i EN, więc to P2 — ale model musi to umożliwiać od początku.

**Independent Test**: Dodać do przykładowych danych język testowy z częściowymi
tłumaczeniami, uruchomić walidator (wynik: poprawny) i sprawdzić raport kompletności
języka.

**Acceptance Scenarios**:

1. **Given** przykładowy zestaw PL/EN, **When** agent doda deklarację języka niemieckiego
   i wersje DE części zadań, **Then** zestaw przechodzi walidację bez zmian w schemacie
   i walidatorze.
2. **Given** zadanie bez wersji w języku DE, **When** treść jest odczytywana dla języka DE,
   **Then** zadanie jest traktowane jako niedostępne w tym języku (bez podstawiania innego
   języka).
3. **Given** zestaw z wieloma językami, **When** autor poprosi walidator o raport
   kompletności, **Then** otrzymuje dla każdego języka liczbę i odsetek zadań, kategorii
   i paczek z wersją w tym języku oraz z wersją zweryfikowaną.
4. **Given** wersja językowa powstała przez tłumaczenie maszynowe, **When** jest zapisana,
   **Then** model przechowuje informację o tym pochodzeniu (z nazwą dostawcy/modelu),
   status weryfikacji i język źródłowy.

---

### User Story 4 - Wytyczne pisania treści neutralnych i bezpiecznych (Priority: P2)

Agent AI tworzący treści korzysta z przewodnika redakcyjnego: jak pisać zadania neutralne
rodzajowo w PL i EN, jak używać tagów, jakie są limity długości, jak oznaczać intensywność
i 18+, czego nie wolno (niebezpieczne czyny, upokarzanie, nacisk na picie, wzmianki
o alkoholu w nazwach kategorii i paczek). Przewodnik jest częścią specyfikacji treści
i będzie udostępniany jako zasób MCP (017).

**Why this priority**: Ustalenie z §6 („treści neutralne rodzajowo na MVP, brak tagów
odmiany”) musi mieć formę wytycznych, zanim powstaną treści wbudowane (009). Nie blokuje
jednak schematu i walidatora, więc P2.

**Independent Test**: Przekazać przewodnik agentowi bez innego kontekstu i poprosić
o 10 zadań różnych typów; sprawdzić, że wszystkie przechodzą walidator i nie zawierają
form rodzajowych odnoszących się do gracza.

**Acceptance Scenarios**:

1. **Given** przewodnik, **When** autor szuka zasady pisania neutralnego rodzajowo
   w języku polskim, **Then** znajduje regułę i co najmniej 5 par przykładów
   „niepoprawnie → poprawnie” (np. „podzieliłeś się” → „zdarzyło ci się podzielić”).
2. **Given** przewodnik, **When** autor sprawdza użycie tagów, **Then** znajduje listę
   wszystkich tagów z opisem znaczenia i przykładem, spójną z katalogiem tagów
   używanym przez walidator.
3. **Given** przykładowe dane, **When** zostaną przejrzane względem przewodnika, **Then**
   wszystkie przykładowe zadania są z nim zgodne (stanowią wzorzec dla autorów).

---

### User Story 5 - Ewolucja schematu bez psucia istniejących treści (Priority: P3)

Zespół (agent) wprowadza w przyszłości zmianę schematu (np. pole płci gracza w fazie 5).
Każdy zestaw treści deklaruje wersję schematu; zmiany zgodne wstecz nie unieważniają
starszych zestawów, a zmiany niezgodne wymagają nowej wersji głównej i opisanej migracji.

**Why this priority**: Treści będą publikowane zdalnie (013) do aplikacji w różnych
wersjach; brak wersjonowania wymusiłby aktualizacje sklepowe. Na MVP istnieje tylko
wersja 1, stąd P3.

**Independent Test**: Sprawdzić, że zestaw w wersji 1.0 jest akceptowany przez walidator
wersji 1.x, a zestaw z deklaracją wersji 2.0 jest odrzucany z czytelnym komunikatem.

**Acceptance Scenarios**:

1. **Given** zestaw deklarujący wersję schematu 1.0, **When** waliduje go walidator
   obsługujący wersję 1.1, **Then** zestaw jest poprawny.
2. **Given** zestaw zawierający pole nieznane w obsługiwanej wersji schematu, **When**
   uruchomiony zostanie walidator, **Then** zgłasza błąd nieznanego pola (chroniąc przed
   literówkami), chyba że pole znajduje się w wyznaczonym miejscu na rozszerzenia.
3. **Given** zasady wersjonowania schematu, **When** autor zmiany szuka, kiedy podnieść
   wersję główną, a kiedy pomocniczą, **Then** znajduje je w dokumentacji schematu.

---

### Edge Cases

- Zadanie trwałe z zakresem losowań, w którym minimum > maksimum, lub z zerowym czasem
  trwania: błąd walidacji.
- Zadanie trwałe bez tekstu zakończenia w jednym z języków, w którym ma treść: błąd
  walidacji (zakończenie musi być ogłoszone w tym samym języku).
- Zadanie z więcej niż jednym tagiem timera lub z timerem poza dozwolonym zakresem
  (5–300 s): błąd walidacji.
- Zadanie trwałe zawierające timer: błąd walidacji (te mechaniki się wykluczają).
- Tag `{sponsor}` w zadaniu, które nie jest sponsorowane: błąd walidacji.
- Tekst alternatywny w zadaniu bez flagi „odwołuje się do picia” lub tekst alternatywny
  z innym zestawem tagów niż treść główna: błąd walidacji. Zadanie z flagą bez tekstu
  alternatywnego w żadnym języku: dozwolone (pomijane w trybie kar alternatywnych).
- Tagi wskazujące konkretnego gracza (`{gracz}`) w zadaniu „dla wszystkich”: błąd
  walidacji; `{wszyscy}` w zadaniu pojedynczym jest dozwolone.
- Zadanie wymagające więcej graczy, niż wynosi minimum gry (np. `{losowy_gracz_2}` wymaga
  3 graczy): model przechowuje lub pozwala wyliczyć minimalną liczbę graczy; samo
  wykluczanie zadania w grze należy do etapów 003 i 005.
- Niedomknięty lub źle zapisany tag (np. `{gracz`, `{timer:abc}`): błąd składni tagu
  z pozycją w tekście.
- Puste lub złożone wyłącznie z białych znaków tytuł albo treść: błąd walidacji.
- Tekst przekraczający limit długości: błąd z informacją o limicie i faktycznej długości
  (długość liczona w znakach widocznych dla użytkownika, z uwzględnieniem znaków
  diakrytycznych i emoji jako pojedynczych znaków).
- Zadanie z wersją w języku, w którym jego kategoria lub paczka nie ma wersji: ostrzeżenie
  (zadanie niedostępne w tym języku; raport kompletności nie liczy go jako dostępnego).
- Kategoria bez żadnego zadania lub paczka bez kategorii: ostrzeżenie (nie błąd), aby
  dopuścić szkice.
- Zadanie wycofane wskazywane jako aktywne przez inne elementy (np. jedyne zadanie
  opublikowanej kategorii): ostrzeżenie.
- Ponowne użycie identyfikatora elementu wycofanego dla nowego elementu: błąd (ID nigdy
  nie są ponownie używane w obrębie zestawu).
- Bardzo duży zestaw (tysiące zadań w wielu językach): walidacja kończy się w czasie
  z SC-006, a raport pozostaje czytelny (grupowanie po elemencie).
- Plik uszkodzony lub w ogóle nie będący zestawem treści: jeden czytelny błąd nadrzędny
  zamiast kaskady błędów.

## Requirements *(mandatory)*

### Functional Requirements

**Zestaw treści i wersjonowanie**

- **FR-001**: Model MUSI definiować zestaw treści jako jeden samodzielny dokument
  zawierający deklarację wersji schematu, listę obsługiwanych języków, paczki,
  kategorie i zadania wraz z ich wersjami językowymi.
- **FR-002**: Schemat MUSI być wersjonowany semantycznie (główna.pomocnicza);
  zmiana niezgodna wstecz wymaga nowej wersji głównej, a walidator MUSI odrzucać zestawy
  w nieobsługiwanej wersji głównej z czytelnym komunikatem.
- **FR-003**: Jeden i ten sam schemat MUSI być używany przez aplikację mobilną, backend/API,
  import/eksport i serwer MCP; schemat MUSI być udostępniony w formie maszynowo czytelnej
  i niezależnej od języka programowania.
- **FR-004**: Schemat MUSI odrzucać pola nieznane (ochrona przed literówkami), z wyjątkiem
  wyznaczonego miejsca na metadane rozszerzeń.

**Identyfikatory i powiązania**

- **FR-005**: Każda paczka, kategoria i zadanie MUSI mieć stabilny identyfikator: globalnie
  unikalny w obrębie typu elementu we wszystkich oficjalnych zestawach treści Spinzy (bez
  przestrzeni nazw zestawu), niezmienny przez cały cykl życia, czytelny (małe litery, cyfry,
  myślniki) i niezależny od języka. Walidator tego etapu sprawdza unikalność w obrębie
  jednego zestawu; unikalność między zestawami weryfikuje bramka publikacji (etapy 013–018).
- **FR-006**: Identyfikatory elementów wycofanych NIE MOGĄ być ponownie użyte.
- **FR-007**: Każde zadanie MUSI należeć do dokładnie jednej kategorii; każda kategoria
  MUSI należeć do dokładnie jednej paczki. Plan dostępu jest określony wyłącznie na
  paczce, a kategoria go dziedziczy (brak nadpisywania na poziomie kategorii).
- **FR-008**: Walidator MUSI wykrywać zerwane powiązania (zadanie → nieistniejąca kategoria,
  kategoria → nieistniejąca paczka, wersja językowa → niezadeklarowany język).

**Paczki i kategorie**

- **FR-009**: Paczka MUSI mieć: identyfikator, nazwę i opis per język, plan dostępu
  (darmowa, premium, płatna, sponsorowana) oraz opcjonalne okno czasowe dostępności
  (od–do, dla paczek sezonowych).
- **FR-010**: Kategoria MUSI mieć: identyfikator, nazwę i krótki opis per język,
  identyfikator ikony i akcent kolorystyczny z zamkniętych list (odpowiadających
  prototypowi `design/`), kolejność wyświetlania oraz flagę 18+.
- **FR-011**: Nazwy i opisy paczek oraz kategorii NIE MOGĄ odnosić się do alkoholu
  (warstwa publiczna, zasada VI); przewodnik redakcyjny MUSI to opisywać, a walidator MUSI
  sprawdzać to na podstawie listy zabronionych słów per język, utrzymywanej jako dane.
  Dopasowanie dotyczy wyłącznie całych słów (bez dopasowania podciągów i rdzeni), bez
  rozróżniania wielkości liter; lista MUSI zawierać wszystkie formy odmiany każdego słowa.
  Listy wszystkich języków są jednym plikiem danych pakietu (poza kodem walidatora);
  dodanie listy dla nowego języka jest zmianą wyłącznie danych, a jej brak powoduje
  ostrzeżenie, nie błąd (FR-024).

**Zadania**

- **FR-012**: Każde zadanie MUSI mieć adresata: „pojedyncze” (wylosowany gracz) albo
  „dla wszystkich”.
- **FR-013**: Zadanie MUSI móc być oznaczone jako: z timerem, trwałe, sponsorowane;
  kombinacje z adresatem MUSZĄ pozwalać wyrazić wszystkie typy z §2.2 (pojedyncze,
  trwałe, dla wszystkich, z timerem, sponsorowane). Zadanie trwałe NIE MOŻE mieć timera.
  Zadanie trwałe MOŻE mieć dowolnego adresata: pojedyncze (przypisane do wylosowanego
  gracza) albo dla wszystkich (wspólna zasada, nieprzypisana do żadnego gracza, więc
  niewygasająca po usunięciu gracza — wykonanie w etapie 006).
- **FR-014**: Zadanie z timerem MUSI zawierać w każdej wersji językowej dokładnie jeden
  tag timera z czasem 5–300 s (spójność między wersjami językowymi: FR-026).
- **FR-015**: Zadanie trwałe MUSI mieć warunek zakończenia: liczbę kolejnych losowań jako
  zakres min–max (1–50, min ≤ max) albo czas trwania w minutach (1–120), oraz tekst
  zakończenia (szablon z tagami) w każdej wersji językowej zadania.
- **FR-016**: Zadanie sponsorowane MUSI mieć nazwę sponsora do wyświetlenia; tag
  `{sponsor}` jest dozwolony wyłącznie w zadaniach sponsorowanych.
- **FR-017**: Zadanie MUSI mieć poziom intensywności z zamkniętej listy: łagodne,
  standard, odważne (zgodnie z ustawieniem „poziom ostrości” z §2.5) oraz flagę 18+.
  Zadanie w kategorii oznaczonej 18+ jest traktowane jako 18+.
- **FR-018**: Zadanie MUSI mieć flagę „odwołuje się do picia” oraz MOŻE mieć w każdej
  wersji językowej opcjonalny tekst alternatywny (bez odwołań do picia) dla trybu „kary
  alternatywne”. W tym trybie zadanie z flagą i tekstem alternatywnym w danym języku
  używa tego tekstu, a zadanie z flagą bez tekstu alternatywnego jest pomijane. Tekst
  alternatywny podlega tym samym regułom tagów, timera i długości co treść główna;
  tekst alternatywny w zadaniu bez flagi jest błędem walidacji.
- **FR-019**: Zadanie MUSI mieć minimalną liczbę graczy wymaganą do jego wylosowania,
  wyliczaną z użytych tagów (np. `{losowy_gracz_2}` → 3) lub podaną jawnie, jeśli jest
  wyższa.

**Wersje językowe i treść**

- **FR-020**: Każde zadanie MUSI mieć wersję w co najmniej jednym zadeklarowanym języku
  oraz jawnie wskazany język źródłowy (zwykle polski — wzorzec według §3.1; brak wartości
  domyślnej).
- **FR-021**: Wersja językowa zadania MUSI zawierać tytuł (≤ 40 znaków) i treść
  (≤ 280 znaków); tekst zakończenia zadania trwałego ≤ 160 znaków (jedno źródło limitów:
  FR-038).
- **FR-022**: Wersja językowa MUSI mieć własne pochodzenie (oryginał, tłumaczenie
  człowieka, tłumaczenie maszynowe z nazwą dostawcy/modelu) i status weryfikacji
  (niezweryfikowana, zweryfikowana automatycznie, zweryfikowana przez człowieka).
- **FR-023**: Brak wersji zadania, kategorii lub paczki w danym języku oznacza
  niedostępność tego elementu w tym języku; model NIE MOŻE przewidywać automatycznego
  podstawiania treści z innego języka. Dostępność dziedziczy się w dół: zadanie jest
  dostępne w danym języku tylko wtedy, gdy wersję w tym języku mają również jego kategoria
  i paczka; w przeciwnym razie walidator zgłasza ostrzeżenie (nie błąd).
- **FR-024**: Języki MUSZĄ być identyfikowane standardowymi kodami (np. `pl`, `en`, `de`)
  i deklarowane w zestawie wraz z nazwą własną; dodanie języka NIE MOŻE wymagać zmiany
  schematu ani walidatora.

**Tagi**

- **FR-025**: Model MUSI zawierać katalog tagów jako dane: `{gracz}`, `{losowy_gracz}`,
  `{losowy_gracz_2}`, `{nastepny_gracz}`, `{wszyscy}`, `{timer:N}`, `{liczba_graczy}`,
  `{numer_rundy}`, `{sponsor}` — z opisem, parametrami, wymaganą liczbą graczy,
  dozwolonym kontekstem (adresat, typ zadania) i rodzajem dozwolonej pozycji w zdaniu
  (FR-028).
- **FR-026**: Nazwy tagów MUSZĄ być identyczne we wszystkich językach (tag jest
  identyfikatorem, nie tekstem); zestaw tagów i parametry timera MUSZĄ być identyczne
  we wszystkich wersjach językowych jednego zadania (z wyjątkiem kolejności).
- **FR-027**: Walidator MUSI wykrywać: nieznane tagi, błędną składnię tagów (z pozycją
  w tekście), tagi niedozwolone w danym kontekście oraz niespójność tagów między
  wersjami językowymi. Rozwiązywanie tagów na tekst gry należy do etapu 003.
- **FR-028**: Model NIE MOŻE zawierać tagów odmiany przez przypadki ani rodzaj (ustalenie
  §6); zmiana ta jest zarezerwowana dla przyszłej wersji głównej schematu. Aby spełnić
  wymóg poprawnej odmiany tagów (konstytucja, zasada V), **każdy** tag MOŻE występować
  wyłącznie w pozycji, w której wstawiony tekst nie wymaga odmiany ani uzgodnienia
  w żadnym języku. Katalog tagów określa dla każdego tagu rodzaj pozycji (dane, bez
  rozgałęzień per język):
  - **forma podstawowa** — tagi wstawiające nazwę lub grupę osób (`{gracz}`,
    `{losowy_gracz}`, `{losowy_gracz_2}`, `{nastepny_gracz}`, `{wszyscy}`, `{sponsor}`):
    tylko tam, gdzie mianownik jest poprawny — podmiot zdania, zwrot oddzielony
    przecinkiem lub etykieta po dwukropku (np. „{gracz}, opowiedz…”, „{wszyscy} piją”,
    „Sponsor: {sponsor}”); niedozwolone np. „daj {gracz}…”, „od {sponsor}”;
  - **liczba bez uzgodnienia** — tagi liczbowe (`{liczba_graczy}`, `{numer_rundy}`):
    tylko w konstrukcjach, w których liczba nie wpływa na formę sąsiednich słów
    (np. „Liczba graczy: {liczba_graczy}”, „Runda {numer_rundy}”); niedozwolone np.
    „{liczba_graczy} graczy”;
  - **samodzielny** — `{timer:N}`: jako osobny element tekstu (np. na końcu po kropce),
    nigdy jako część zdania wymagająca uzgodnienia (np. niedozwolone „masz {timer:30}
    sekund”).
  Przestrzeganie pozycji nie jest sprawdzane przez walidator (zależy od gramatyki
  języka); zapewniają je przewodnik redakcyjny z przykładami poprawnymi i błędnymi dla
  każdego rodzaju pozycji, przegląd przykładowych danych oraz kontrola agentowa (SC-007).
  Przykładowe dane MUSZĄ spełniać tę regułę.

**Pochodzenie i workflow**

- **FR-029**: Każda paczka, kategoria i zadanie MUSI mieć pochodzenie (człowiek, AI,
  import), opcjonalny opis źródła (np. nazwa agenta/modelu, plik importu) i status
  workflow: szkic, do przeglądu, opublikowane, wycofane.
- **FR-029a**: Każda paczka, kategoria i zadanie MUSI mieć numer rewizji (liczba całkowita
  ≥ 1), zwiększany przy każdej zmianie treści lub atrybutów elementu, w tym jego wersji
  językowych. Model przechowuje wyłącznie bieżącą rewizję; historia poprzednich rewizji
  i ich przywracanie należą do backendu (etapy 012/015).
- **FR-030**: Element jest dostępny dla graczy wyłącznie wtedy, gdy ma status
  „opublikowane”, a jego wersja w danym języku istnieje; walidator MUSI umieć sprawdzić
  zestaw w trybie „do publikacji/wbudowania”, odrzucając elementy opublikowane wskazujące
  na elementy nieopublikowane.

**Walidator**

- **FR-031**: Walidator MUSI zwracać wszystkie znalezione problemy w jednym przebiegu,
  z podziałem na błędy (blokujące) i ostrzeżenia, a każdy problem MUSI zawierać:
  identyfikator elementu, język (jeśli dotyczy), ścieżkę pola, kod reguły, czytelny opis
  i — gdy to możliwe — oczekiwaną wartość.
- **FR-032**: Wynik walidatora MUSI być dostępny w formie ustrukturyzowanej (dla agentów,
  CI, importu i MCP) i czytelnej tekstowej, a uruchomienie MUSI być deterministyczne,
  nieinteraktywne i zwracać kod wyniku pozwalający zatrzymać proces CI.
- **FR-033**: Walidator MUSI generować raport kompletności języków (liczba i odsetek
  elementów z wersją językową i z wersją zweryfikowaną, per język).
- **FR-034**: Walidator MUSI działać bez połączenia z internetem i być możliwy do użycia
  zarówno jako biblioteka (aplikacja, backend, MCP), jak i z wiersza poleceń (agent, CI).

**Przykładowe dane i dokumentacja**

- **FR-035**: Repozytorium MUSI zawierać przykładowy poprawny zestaw treści PL/EN
  pokrywający każdy typ zadania, każdy tag, każdą flagę, każdy plan dostępu paczki,
  oba warianty zakończenia zadania trwałego oraz zadanie trwałe dla obu adresatów, oparty
  na przykładach z prototypu i §2.2 (przepisanych neutralnie rodzajowo).
- **FR-036**: Repozytorium MUSI zawierać zestaw celowo błędnych przykładów, po jednym
  na każdą regułę walidacji, wykorzystywany w testach walidatora.
- **FR-037**: Repozytorium MUSI zawierać przewodnik redakcyjny (PL i EN) obejmujący:
  pisanie neutralne rodzajowo z przykładami, użycie tagów (w tym dozwolone pozycje
  każdego tagu bez odmiany i uzgodnienia, FR-028), limity długości, dobór
  intensywności i 18+, zasady bezpieczeństwa uczestników (§4.5) i warstwy publicznej,
  tryb kar alternatywnych oraz zasady wersjonowania schematu.
- **FR-038**: Przewodnik, katalog tagów, limity i listy zamknięte (plany, intensywności,
  ikony, kolory, statusy) MUSZĄ mieć jedno źródło prawdy, z którego korzystają schemat,
  walidator i dokumentacja (bez ręcznie kopiowanych list).

### Key Entities

- **Zestaw treści (Content set)**: samodzielny dokument z wersją schematu, listą języków,
  paczkami, kategoriami i zadaniami; jednostka walidacji, wbudowania i publikacji.
- **Język (Language)**: kod języka, nazwa własna; deklarowany w zestawie.
- **Paczka (Pack)**: grupuje kategorie; ma plan dostępu (darmowa / premium / płatna /
  sponsorowana), opcjonalne okno czasowe, nazwę i opis per język, numer rewizji, pochodzenie
  i status.
- **Kategoria (Category)**: grupuje zadania; nazwa i opis per język, ikona, kolor,
  kolejność, flaga 18+, powiązanie z paczką, numer rewizji, pochodzenie i status.
- **Zadanie (Task)**: adresat (pojedyncze / dla wszystkich), oznaczenia (timer, trwałe,
  sponsorowane), intensywność, flaga 18+, flaga „odwołuje się do picia”, minimalna
  liczba graczy, język źródłowy, kategoria, numer rewizji, pochodzenie, status.
- **Wersja językowa zadania (Task localization)**: język, tytuł, treść (szablon z tagami),
  opcjonalny tekst alternatywny (tryb kar alternatywnych), tekst zakończenia (dla zadań
  trwałych), pochodzenie tłumaczenia, status weryfikacji.
- **Warunek zakończenia zadania trwałego (Ongoing task end condition)**: zakres losowań
  (min–max) albo czas trwania w minutach.
- **Tag szablonu (Template tag)**: nazwa, parametry, opis, wymagana liczba graczy,
  dozwolony kontekst.
- **Wynik walidacji (Validation report)**: lista błędów i ostrzeżeń z lokalizacją i kodem
  reguły, status ogólny, raport kompletności języków.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Przykładowy zestaw treści wyraża 100% typów zadań z §2.2, 100% tagów z §2.4
  i wszystkie parametry zadań trwałych z §2.3 i przechodzi walidację z zerową liczbą błędów.
- **SC-002**: Każda reguła walidacji ma co najmniej jeden błędny przykład, a walidator
  zgłasza dla niego dokładnie oczekiwany kod reguły i miejsce — 100% przykładów.
- **SC-003**: Agent AI otrzymujący wyłącznie raport walidatora naprawia co najmniej 90%
  błędów z zestawu błędnych przykładów w jednej próbie, bez czytania definicji schematu.
- **SC-004**: Dodanie trzeciego języka do przykładowych danych wymaga zmian wyłącznie
  w danych (0 zmian w schemacie i walidatorze), co potwierdza test.
- **SC-005**: Ten sam plik przykładowego zestawu jest akceptowany przez walidator
  uruchomiony jako biblioteka i z wiersza poleceń z identycznym wynikiem.
- **SC-006**: Walidacja zestawu 5 000 zadań w 3 językach (sam przebieg walidatora, bez
  generowania danych) kończy się w czasie poniżej 5 sekund na standardowym runnerze CI
  (GitHub Actions `ubuntu-latest`) i na komputerze deweloperskim z Node ≥ 22.18.
- **SC-007**: 10 zadań wygenerowanych przez agenta wyłącznie na podstawie przewodnika
  redakcyjnego przechodzi walidację, a przegląd nie wykazuje w nich form rodzajowych
  odnoszących się do graczy ani tagów w pozycjach niedozwolonych przez FR-028.
- **SC-008**: Pokrycie testami reguł walidatora wynosi 100% (każda reguła ma test
  przypadku poprawnego i błędnego).

## Assumptions

- Pytanie otwarte #6 rozstrzygnięte przez właściciela (2026-12-14): limit 3 aktywnych
  zadań trwałych naraz i wygasanie zadania po usunięciu gracza. To reguła gry realizowana
  w etapie 006 (z możliwością zdalnej konfiguracji w etapie 021); model treści nie
  przechowuje tego limitu.
- Rozstrzygnięcia właściciela (2026-12-14): kategoria należy do dokładnie jednej paczki,
  a plan dostępu jest tylko na paczce (FR-007); kary alternatywne = flaga „odwołuje się
  do picia” + opcjonalny tekst alternatywny (FR-018).
- Nazwy tagów są polskie, jak w §2.4 (`{gracz}`, `{losowy_gracz}`, …), i obowiązują we
  wszystkich językach jako identyfikatory; prototyp `design/` (`{player}`, `{other}`) nie
  jest wiążący.
- Limity długości (tytuł 40, treść 280, zakończenie 160 znaków), zakres timera (5–300 s)
  i zakresy zadań trwałych (1–50 losowań, 1–120 min) są wartościami domyślnymi do
  potwierdzenia przy warsztacie treści; zmiana limitów jest zmianą pomocniczą schematu.
- „Partner” jako oznaczenie zadania sponsorowanego jest tekstem interfejsu (i18n z etapu
  001), a nie polem treści. Pełny model sponsorów i kampanii (limity, targetowanie)
  należy do fazy 5.
- Okna czasowe paczek są przechowywane w modelu, ale ich respektowanie w aplikacji należy
  do etapu 013; logika zakupów i odblokowań do etapu 022.
- Kontrola wzmianek o alkoholu w nazwach kategorii/paczek opiera się na liście słów
  per język (dokładne dopasowanie całych słów, wszystkie formy odmiany wpisane jawnie,
  jeden plik danych dla wszystkich języków); pełna kontrola bezpieczeństwa treści (agent-recenzent) i wykrywanie
  duplikatów semantycznych należą do etapów 015–018.
- Własne paczki użytkowników (faza 5) otrzymają odrębną przestrzeń identyfikatorów
  (np. prefiks), aby nie kolidować z globalnymi ID oficjalnych treści; jej definicja
  należy do tamtej fazy.
- Format CSV/XLSX i jego mapowanie na schemat należą do etapu 016; ten etap definiuje
  kanoniczny format dokumentu.
- Kod przyjmuje angielskie nazwy domenowe (np. `pack`, `category`, `task`,
  `ongoingTask`) zgodnie z zasadą I; specyfikacja używa nazw polskich dla czytelności.
- Lokalizacja schematu, walidatora i danych w repozytorium (współdzielony pakiet
  z możliwością użycia przez aplikację z etapu 001 i przyszły panel) jest ustalana
  w `/speckit-plan`.
- Etap 001 (fundament aplikacji) nie jest wymagany do realizacji tego etapu; integracja
  z aplikacją następuje w etapach 004 i 009.
