# Feature Specification: Fundament aplikacji mobilnej

**Feature Branch**: `001-app-foundation`

**Created**: 2026-12-12

**Status**: Draft

**Input**: User description: "roadmap #001" — etap 001 z `docs/sdd-roadmap.md`: szkielet
aplikacji mobilnej (iOS i Android) z nawigacją, i18n PL/EN jako danymi, motywem ciemnym/jasnym
i tokenami wizualnymi z prototypu, lokalnym zapisem preferencji, CI i testami; wynik —
uruchamialna pusta aplikacja z przełączaniem języka i motywu.

**Źródła**: `docs/business_description.md` §1 (grupa docelowa, warunki użycia), §2.5
(języki, ustawienia, offline-first, dostępność), §5 Faza 0 (decyzja o technologii),
§6 pytania #8 i #9, §7 (prompt v0: styl wizualny, ekrany Home i Settings);
`docs/sdd-roadmap.md` etap 001; prototyp `design/` (tokeny kolorów, układ Home/Settings);
`.specify/memory/constitution.md` zasady I–V, VII, VIII.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Uruchomienie aplikacji na telefonie (Priority: P1)

Host imprezy instaluje aplikację na swoim telefonie (iOS lub Android) i ją uruchamia. Widzi
ekran startowy z nazwą aplikacji, głównym przyciskiem rozpoczęcia gry (na tym etapie bez
działania lub z informacją „wkrótce”) oraz wejściem do ustawień. Aplikacja startuje bez
internetu i bez logowania.

**Why this priority**: Bez uruchamialnej aplikacji na obu platformach żaden kolejny etap
roadmapy (004–010) nie może być zbudowany ani zweryfikowany. To minimalny dowód, że fundament
działa.

**Independent Test**: Zainstalować build na urządzeniu/emulatorze iOS i Android w trybie
samolotowym, uruchomić i zobaczyć ekran startowy z działającym przejściem do ustawień
i powrotem.

**Acceptance Scenarios**:

1. **Given** świeżo zainstalowana aplikacja i brak połączenia z internetem, **When** użytkownik
   ją uruchamia, **Then** w czasie określonym w SC-001 (< 3 s) widzi ekran startowy bez komunikatów o błędach
   i bez prośby o logowanie.
2. **Given** ekran startowy, **When** użytkownik wybiera wejście do ustawień, **Then** widzi
   ekran ustawień, a przycisk/gest powrotu przenosi go z powrotem na ekran startowy.
3. **Given** ekran startowy, **When** użytkownik używa systemowego gestu/przycisku „wstecz”,
   **Then** aplikacja zachowuje się zgodnie z konwencją platformy (Android: zamknięcie/
   zminimalizowanie z ekranu głównego; iOS: brak nieoczekiwanej akcji).
4. **Given** ekran startowy, **When** użytkownik wybiera główny przycisk „Nowa gra”, **Then**
   aplikacja nie zawiesza się i jasno komunikuje, że funkcja jest w przygotowaniu.

---

### User Story 2 - Zmiana języka interfejsu (Priority: P1)

Użytkownik otwiera ustawienia i zmienia język interfejsu między polskim a angielskim. Wszystkie
widoczne teksty zmieniają się natychmiast, a wybór jest pamiętany po ponownym uruchomieniu.
Przy pierwszym uruchomieniu aplikacja dobiera język do ustawień telefonu.

**Why this priority**: Wielojęzyczność od dnia 1 jest wyróżnikiem produktu i zasadą
konstytucji (V). Fundament musi udowodnić, że język jest danymi, zanim powstaną ekrany gry.

**Independent Test**: Uruchomić aplikację z telefonem ustawionym na polski → interfejs po
polsku; przełączyć na angielski w ustawieniach → wszystkie teksty po angielsku; zamknąć
i uruchomić ponownie → nadal angielski.

**Acceptance Scenarios**:

1. **Given** pierwsze uruchomienie i język telefonu polski, **When** aplikacja startuje,
   **Then** interfejs jest po polsku.
2. **Given** pierwsze uruchomienie i język telefonu inny niż polski i angielski (np. niemiecki),
   **When** aplikacja startuje, **Then** interfejs jest po angielsku.
3. **Given** interfejs po polsku, **When** użytkownik wybiera w ustawieniach „English”,
   **Then** wszystkie teksty na bieżącym ekranie i kolejnych ekranach są po angielsku bez
   restartu aplikacji.
4. **Given** użytkownik wybrał język ręcznie, **When** zamknie i ponownie uruchomi aplikację
   (także po zmianie języka telefonu), **Then** obowiązuje język wybrany ręcznie.
5. **Given** zespół chce dodać trzeci język, **When** dostarczy wyłącznie nowy słownik tekstów
   interfejsu, **Then** język pojawia się na liście wyboru i działa bez zmian w logice
   aplikacji.

---

### User Story 3 - Zmiana motywu ciemny/jasny (Priority: P2)

Użytkownik przełącza w ustawieniach motyw między ciemnym (domyślny, „imprezowy”) a jasnym.
Zmiana jest natychmiastowa, obejmuje wszystkie ekrany i jest pamiętana po restarcie. Wygląd
odpowiada stylowi wizualnemu z prototypu (ciemne tło, neonowe akcenty, zaokrąglone elementy,
duże cele dotykowe).

**Why this priority**: Ciemny motyw jest kluczowy dla warunków użycia (słabe światło), ale
aplikacja pozostaje wartościowa jako fundament nawet z jednym motywem — stąd P2.

**Independent Test**: Uruchomić aplikację → ciemny motyw; przełączyć na jasny → wszystkie
ekrany jasne; restart → nadal jasny.

**Acceptance Scenarios**:

1. **Given** pierwsze uruchomienie, **When** aplikacja startuje, **Then** używany jest motyw
   ciemny niezależnie od ustawień systemu.
2. **Given** motyw ciemny, **When** użytkownik wybiera motyw jasny, **Then** wszystkie
   elementy bieżącego ekranu i kolejnych ekranów zmieniają kolorystykę natychmiast.
3. **Given** wybrany motyw jasny, **When** aplikacja zostanie zamknięta i ponownie
   uruchomiona, **Then** startuje w motywie jasnym, bez widocznego „mignięcia” motywu ciemnego.
4. **Given** dowolny motyw, **When** sprawdzany jest kontrast tekstu i elementów sterujących,
   **Then** spełnia on poziom WCAG AA.

---

### User Story 4 - Zautomatyzowana kontrola jakości zmian (Priority: P2)

Agent AI lub programista wprowadza zmianę w kodzie aplikacji. Automatyczny proces sprawdza
formatowanie, lint, typowanie i testy oraz buduje aplikację na obie platformy; zmiana nie
może zostać scalona, jeśli którakolwiek bramka nie przechodzi. Zestaw zawiera przykładowe
testy jednostkowe i co najmniej jeden test przepływu (start → ustawienia → zmiana języka
i motywu).

**Why this priority**: Konstytucja (III, VIII) wymaga, aby agenci mogli bezpiecznie zmieniać
kod bez udziału człowieka — to wymaga bramek od pierwszego etapu. Nie jest to jednak widoczne
dla końcowego użytkownika, więc P2.

**Independent Test**: Otworzyć zmianę wprowadzającą celowo błędny test lub zahardkodowany
tekst UI → proces kończy się porażką z czytelnym komunikatem; po poprawce → sukces.

**Acceptance Scenarios**:

1. **Given** zmiana z niezdanym testem, **When** uruchamia się automatyczna kontrola,
   **Then** kończy się porażką i wskazuje niezdany test.
2. **Given** zmiana dodająca tekst widoczny dla użytkownika z pominięciem słownika
   tłumaczeń, **When** uruchamia się kontrola, **Then** kończy się porażką z informacją
   o zahardkodowanym tekście.
3. **Given** zmiana, w której brakuje klucza tłumaczenia w jednym z obsługiwanych języków,
   **When** uruchamia się kontrola, **Then** kończy się porażką i wskazuje brakujący klucz
   i język.
4. **Given** poprawna zmiana, **When** uruchamia się kontrola, **Then** wszystkie bramki
   przechodzą, a w wyniku dostępne są buildy na iOS i Android możliwe do uruchomienia
   na emulatorze/symulatorze.
5. **Given** świeża kopia repozytorium, **When** agent wykonuje udokumentowane polecenia
   instalacji i uruchomienia, **Then** aplikacja startuje lokalnie bez ręcznej interwencji
   człowieka.

---

### User Story 5 - Dostępność fundamentu (Priority: P3)

Użytkownik korzystający z większej czcionki systemowej, czytnika ekranu lub opcji
ograniczenia animacji może swobodnie korzystać z ekranu startowego i ustawień.

**Why this priority**: Wymóg konstytucji (VII) od pierwszego dnia; na tym etapie dotyczy
tylko dwóch ekranów, więc ryzyko i koszt są niskie.

**Independent Test**: Włączyć największy rozmiar czcionki i czytnik ekranu w systemie,
przejść przez ekran startowy i ustawienia, zmienić język i motyw.

**Acceptance Scenarios**:

1. **Given** systemowy rozmiar czcionki ustawiony na największy, **When** użytkownik
   przegląda ekran startowy i ustawienia, **Then** tekst skaluje się, nie jest obcięty
   i wszystkie elementy pozostają dostępne (w razie potrzeby przez przewijanie).
2. **Given** włączony czytnik ekranu, **When** użytkownik nawiguje po ekranach, **Then**
   każdy element interaktywny ma zrozumiałą etykietę w bieżącym języku i informację
   o stanie (np. który język/motyw jest wybrany).
3. **Given** włączona systemowa opcja ograniczenia ruchu, **When** użytkownik przechodzi
   między ekranami, **Then** przejścia są ograniczone do minimum.
4. **Given** dowolny element interaktywny, **When** mierzony jest jego obszar dotyku,
   **Then** ma co najmniej 48×48 punktów (dp/pt).

---

### Edge Cases

- Brak tłumaczenia danego klucza w wybranym języku w zbudowanej aplikacji: wyświetlany jest
  tekst w języku zapasowym (angielski), a nie techniczny klucz ani pusty element.
- Zapisane preferencje są uszkodzone lub wskazują nieobsługiwany już język/motyw: aplikacja
  startuje z wartościami domyślnymi zamiast się zawieszać.
- Zmiana języka lub motywu telefonu w trakcie działania aplikacji, gdy użytkownik wcześniej
  wybrał wartość ręcznie: wybór użytkownika ma pierwszeństwo.
- Bardzo długie tłumaczenia (np. przyszłe języki z dłuższymi słowami): układ nie łamie się,
  tekst zawija się zamiast nachodzić na inne elementy.
- Urządzenia z wcięciami ekranu (notch, wyspa, pasek gestów): treść mieści się w bezpiecznym
  obszarze.
- Obrót urządzenia: aplikacja działa w orientacji pionowej; obrót nie psuje układu.
- Mały ekran (ok. 320 pt szerokości) i duży telefon: ekrany są czytelne i w pełni użyteczne.
- Brak miejsca na urządzeniu przy zapisie preferencji: aplikacja działa dalej z bieżącymi
  ustawieniami w pamięci, bez awarii.

## Requirements *(mandatory)*

### Functional Requirements

**Platformy i uruchomienie**

- **FR-001**: Aplikacja MUSI dać się zbudować, zainstalować i uruchomić na iOS i Android
  z jednego repozytorium.
- **FR-002**: Aplikacja MUSI startować i działać w pełni bez połączenia z internetem oraz bez
  konta czy logowania.
- **FR-003**: Aplikacja MUSI zawierać ekran startowy z nazwą aplikacji (robocza: „Spinzy”),
  głównym przyciskiem „Nowa gra” (na tym etapie z komunikatem „wkrótce”) oraz wejściem
  do ustawień.
- **FR-004**: Aplikacja MUSI zawierać ekran ustawień z wyborem języka i motywu oraz
  możliwością powrotu do ekranu startowego.
- **FR-005**: Nawigacja MUSI respektować konwencje platform (systemowy przycisk/gest
  wstecz) i umożliwiać dodawanie kolejnych ekranów w następnych etapach bez przebudowy
  istniejących.
- **FR-006**: Aplikacja MUSI działać w orientacji pionowej i respektować bezpieczny obszar
  ekranu.

**Język (i18n)**

- **FR-007**: Wszystkie teksty widoczne dla użytkownika (w tym etykiety dla czytnika ekranu)
  MUSZĄ pochodzić ze słowników tłumaczeń identyfikowanych kluczami; tekst zahardkodowany
  w kodzie interfejsu jest niedozwolony.
- **FR-008**: Aplikacja MUSI obsługiwać polski i angielski; lista dostępnych języków MUSI
  wynikać z dostępnych słowników, tak aby dodanie języka wymagało wyłącznie dostarczenia
  słownika.
- **FR-009**: Przy pierwszym uruchomieniu język MUSI być dobrany do języka urządzenia,
  jeśli jest obsługiwany; w przeciwnym razie MUSI to być angielski.
- **FR-010**: Zmiana języka w ustawieniach MUSI działać natychmiast, bez restartu, i być
  zapamiętana lokalnie.
- **FR-011**: Brakujące tłumaczenie MUSI być zastępowane tekstem w języku zapasowym
  (angielski) w działającej aplikacji, a jednocześnie wykrywane jako błąd przez
  automatyczną kontrolę jakości.
- **FR-012**: Nazwy języków na liście wyboru MUSZĄ być wyświetlane w ich własnym języku
  (np. „Polski”, „English”).

**Motyw i styl wizualny**

- **FR-013**: Aplikacja MUSI oferować motyw ciemny (domyślny) i jasny; zmiana działa
  natychmiast na wszystkich ekranach i jest zapamiętana lokalnie.
- **FR-014**: Kolory, typografia, zaokrąglenia i odstępy MUSZĄ być zdefiniowane w jednym
  źródle tokenów wizualnych, odwzorowujących paletę prototypu (`design/`: ciemne tło
  granatowo-czarne, akcenty różowy/magenta, niebieski, limonkowy), z wariantem dla każdego
  motywu.
- **FR-015**: Przy starcie aplikacji MUSI być od razu stosowany zapisany motyw, bez
  widocznego przełączenia z innego motywu.

**Lokalny zapis**

- **FR-016**: Preferencje użytkownika (język, motyw) MUSZĄ być przechowywane wyłącznie
  lokalnie na urządzeniu i przetrwać restart aplikacji oraz urządzenia.
- **FR-017**: Uszkodzone lub nieobsługiwane zapisane wartości MUSZĄ być ignorowane
  na rzecz wartości domyślnych, bez awarii.
- **FR-018**: Mechanizm lokalnego zapisu MUSI umożliwiać przechowywanie kolejnych danych
  w następnych etapach (np. ostatnia ekipa graczy) i usunięcie wszystkich danych użytkownika.

**Dostępność**

- **FR-019**: Elementy interaktywne MUSZĄ mieć obszar dotyku co najmniej 48×48 pt/dp.
- **FR-020**: Tekst MUSI skalować się zgodnie z systemowym rozmiarem czcionki bez obcinania
  treści.
- **FR-021**: Kontrast tekstu i elementów sterujących MUSI spełniać WCAG AA w obu motywach.
- **FR-022**: Elementy interaktywne MUSZĄ mieć etykiety i stany dostępne dla czytników
  ekranu; wybór (język, motyw) nie może być komunikowany wyłącznie kolorem.
- **FR-023**: Aplikacja MUSI respektować systemową opcję ograniczenia ruchu.

**Jakość i automatyzacja**

- **FR-024**: Repozytorium MUSI zawierać automatyczny proces kontroli zmian uruchamiany
  dla każdej zmiany, obejmujący: formatowanie, lint, typowanie, testy jednostkowe, testy
  przepływu użytkownika, wykrywanie zahardkodowanych tekstów UI, kompletność kluczy
  tłumaczeń we wszystkich językach oraz budowanie aplikacji na iOS i Android.
- **FR-025**: Repozytorium MUSI zawierać udokumentowane, deterministyczne polecenia do
  instalacji zależności, uruchomienia aplikacji lokalnie, uruchomienia testów i kontroli
  jakości — wykonywalne przez agenta AI bez interakcji.
- **FR-026**: Aplikacja MUSI być uruchamialna w środowisku umożliwiającym agentowi AI
  automatyczną weryfikację kryteriów akceptacji (klikanie przez przepływy i odczyt stanu
  ekranu) bez fizycznego urządzenia.
- **FR-027**: Struktura projektu MUSI umożliwiać wydzielenie czystej logiki domenowej
  (np. przyszły silnik szablonów z etapu 003) do współdzielenia z panelem administracyjnym.
- **FR-028**: Repozytorium NIE MOŻE zawierać sekretów; konfiguracja środowiskowa
  przekazywana jest przez zmienne/sekrety procesu automatycznego.

**Prywatność**

- **FR-029**: Na tym etapie aplikacja NIE MOŻE wysyłać żadnych danych poza urządzenie
  (brak analityki, reklam, zdalnych żądań).

### Key Entities

- **Preferencje aplikacji**: lokalnie zapisane ustawienia użytkownika — wybrany język
  (lub brak wyboru = język z urządzenia), wybrany motyw (ciemny/jasny). Rozszerzane
  w etapie 007 (dźwięki, haptyka, czas obrotu itd.).
- **Słownik tłumaczeń**: zestaw tekstów interfejsu dla jednego języka — kod języka, nazwa
  własna języka, mapowanie klucz → tekst. Język angielski pełni rolę zapasowego.
- **Tokeny wizualne**: nazwane wartości stylu (kolory semantyczne, typografia, promienie,
  odstępy, minimalny cel dotyku) z wariantem dla każdego motywu.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Aplikacja uruchamia się na iOS i Android (emulator/symulator oraz co najmniej
  jedno urządzenie lub jego odpowiednik w chmurze) i wyświetla ekran startowy w czasie
  poniżej 3 sekund od zimnego startu na urządzeniu średniej klasy.
- **SC-002**: 100% tekstów widocznych na ekranach startowym i ustawień zmienia się po
  przełączeniu języka, bez restartu aplikacji.
- **SC-003**: Zmiana języka lub motywu jest widoczna w czasie krótszym niż 0,5 sekundy
  od wyboru.
- **SC-004**: Wybrany język i motyw są zachowane w 100% prób ponownego uruchomienia
  (min. 10 prób na platformę, w tym po restarcie urządzenia).
- **SC-005**: Dodanie trzeciego języka testowego wymaga zmian wyłącznie w plikach
  słownikowych (0 zmian w logice aplikacji), co jest potwierdzone testem.
- **SC-006**: Automatyczna kontrola jakości wykrywa w 100% przypadków celowo wprowadzone:
  niezdany test, zahardkodowany tekst UI i brakujący klucz tłumaczenia.
- **SC-007**: Pełna automatyczna kontrola jakości dla zmiany (wszystkie bramki, czas
  zegarowy od startu do wyniku) kończy się w czasie poniżej 20 minut.
- **SC-008**: Agent AI, startując ze świeżej kopii repozytorium i dokumentacji, uruchamia
  aplikację i przechodzi przepływ start → ustawienia → zmiana języka i motywu bez udziału
  człowieka.
- **SC-009**: Audyt dostępności ekranu startowego i ustawień (kontrast, cele dotyku,
  etykiety, skalowanie czcionki) w obu motywach nie wykazuje naruszeń poziomu WCAG AA.
- **SC-010**: Aplikacja działa w trybie samolotowym bez błędów i bez prób połączeń
  sieciowych.

## Assumptions

- Wybór konkretnej technologii mobilnej (cross-platform vs natywna) i narzędzi następuje
  w `/speckit-plan` tego etapu; pytanie otwarte #8 (zespół i budżet) przyjmujemy jako:
  MVP budują głównie agenci AI, więc preferowany jest jeden kod dla obu platform z dobrym
  wsparciem testów i automatyzacji — do potwierdzenia w planie.
- Pytanie otwarte #9 (marka): używamy roboczej nazwy „Spinzy” i roboczego identyfikatora
  aplikacji; zmiana nazwy przed premierą ma być możliwa przez konfigurację/słowniki.
- Domyślny motyw to ciemny (warunki użycia z §1); podążanie za motywem systemowym nie jest
  wymagane na tym etapie.
- Pozostałe ustawienia z §2.5 (dźwięki, haptyka, czas obrotu, ostrość, 18+, zgody, konta,
  zakupy) należą do etapów 007, 008, 020–025 i są poza zakresem; ekran ustawień zawiera
  na razie tylko język i motyw.
- Ekrany gry (gracze, kategorie, koło, karta) należą do etapów 004–006; „Nowa gra” jest
  tylko punktem zaczepienia.
- Zbieranie crashy i analityka należą do etapu 008; na tym etapie brak jakiejkolwiek
  komunikacji sieciowej.
- Publikacja w sklepach i podpisywanie buildów dystrybucyjnych są poza zakresem (etap 027);
  wystarczą buildy uruchamialne na emulatorach/symulatorach i urządzeniach deweloperskich.
- Ikona i ekran powitalny systemu mogą być tymczasowe (placeholder z prototypu).
- Prototyp `design/` jest referencją wizualną; jego kod nie jest przenoszony 1:1.
- Obsługiwane są aktualnie wspierane wersje systemów iOS i Android (konkretne minimalne
  wersje do ustalenia w planie).
