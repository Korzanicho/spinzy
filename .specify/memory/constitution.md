<!--
Sync Impact Report
- Version change: template (unversioned) → 1.0.0
- Modified principles (template placeholders → concrete):
  - [PRINCIPLE_1_NAME] → I. Czytelność i kod samodokumentujący się (NON-NEGOTIABLE)
  - [PRINCIPLE_2_NAME] → II. Prostota i brak duplikacji (KISS, DRY, YAGNI)
  - [PRINCIPLE_3_NAME] → III. Test-First (NON-NEGOTIABLE)
  - [PRINCIPLE_4_NAME] → IV. Offline-first i gra bez konta
  - [PRINCIPLE_5_NAME] → V. Język jako dane (i18n)
- Added principles: VI. Neutralna warstwa publiczna i nieinwazyjna monetyzacja,
  VII. Prywatność i dostępność, VIII. Autonomia agenta AI (AI-first)
- Added sections: Ograniczenia produktowe i techniczne; Przepływ pracy i bramki jakości
- Removed sections: none
- Deliberate deviation from docs: roadmap Etap 000 and business_description.md §3.1/§4.5
  require human-only content publication; this constitution replaces that with Principle VIII
  (agent publishes after automated gates). Docs remain to be aligned (follow-up).
- Templates: not modified (they read the constitution at runtime).
- Follow-up TODOs: none.
-->

# Spinzy Constitution

## Core Principles

### I. Czytelność i kod samodokumentujący się (NON-NEGOTIABLE)

Kod MUSI być zrozumiały dla człowieka i agenta AI bez komentarzy wyjaśniających, *co* robi.

- Nazwy (plików, modułów, typów, funkcji, zmiennych, testów) MUSZĄ wyrażać intencję i używać
  języka domeny z `docs/business_description.md` (np. `player`, `wheel`, `persistentTask`,
  `category`), spójnie w całym kodzie. Zakazane są skróty i nazwy ogólne (`data`, `info`,
  `handle`, `utils`, `helper`, `manager`) bez kwalifikatora domenowego.
- Funkcja robi jedną rzecz na jednym poziomie abstrakcji; jeśli jej opis wymaga słowa „i”,
  MUSI zostać podzielona.
- Struktura katalogów MUSI odzwierciedlać domenę/funkcjonalność (feature-first), tak aby po
  samej ścieżce było wiadomo, *gdzie* dzieje się dana logika.
- Wartości magiczne MUSZĄ być nazwanymi stałymi; warunki złożone MUSZĄ być wydzielone do
  nazwanych predykatów.
- Komentarze są dozwolone wyłącznie dla *dlaczego*: nieoczywiste ograniczenia biznesowe,
  prawne, platformowe lub obejścia błędów zewnętrznych. Komentarz powtarzający kod jest błędem.
- Kod MUSI przechodzić linter i formatter projektu bez wyjątków wyłączanych lokalnie bez
  uzasadnienia.

Uzasadnienie: kod czytają głównie agenci AI i ludzie przeskakujący między etapami roadmapy;
semantyczne nazwy i przewidywalna struktura są tańsze niż dokumentacja, która się starzeje.

### II. Prostota i brak duplikacji (KISS, DRY, YAGNI)

- Wybieramy najprostsze rozwiązanie spełniające aktualną specyfikację. Abstrakcje, wzorce,
  warstwy i zależności dodajemy dopiero, gdy wymaga ich bieżący wymóg — nie „na przyszłość”.
- Każda wiedza (reguła biznesowa, schemat danych, stała, tekst UI) MUSI mieć jedno źródło
  prawdy. Duplikację logiki usuwamy najpóźniej przy trzecim wystąpieniu (rule of three);
  wcześniejsze scalanie jest dozwolone tylko, gdy fragmenty reprezentują tę samą regułę
  domenową, a nie przypadkowo podobny kod.
- Każda nowa zależność zewnętrzna MUSI mieć uzasadnienie w `plan.md` (co zastępuje, dlaczego
  nie wystarcza platforma/istniejący kod).
- Odstępstwo od prostoty MUSI być wpisane w tabelę „Complexity Tracking” planu.

Uzasadnienie: mniej kodu i mniej pośrednich warstw oznacza mniej miejsc, w których człowiek
lub agent musi szukać, co się dzieje.

### III. Test-First (NON-NEGOTIABLE)

- TDD jest obowiązkowe: test opisujący zachowanie → test nie przechodzi (red) → minimalna
  implementacja (green) → refaktoryzacja z zielonymi testami.
- Testy MUSZĄ opisywać zachowanie w języku domeny (nazwa testu czytana jak zdanie wymagania),
  nie szczegóły implementacji.
- Logika domenowa (silnik szablonów i odmiana, losowanie koła, zadania trwałe, timery,
  filtrowanie treści) MUSI mieć testy jednostkowe; przepływy użytkownika z kryteriów
  akceptacji specyfikacji MUSZĄ mieć testy integracyjne/E2E.
- Zmiana nie jest ukończona, dopóki pełny zestaw testów nie przechodzi lokalnie i w CI.
- Błąd naprawiamy, zaczynając od testu, który go reprodukuje.

Uzasadnienie: testy są wykonywalną specyfikacją, która pozwala agentom AI bezpiecznie
zmieniać kod bez udziału człowieka (patrz zasada VIII).

### IV. Offline-first i gra bez konta

- Pełna rozgrywka MUSI działać bez internetu: wbudowana paczka bazowa + lokalny cache treści
  pobranych zdalnie. Brak sieci nigdy nie blokuje startu ani trwającej gry.
- Gra MUSI być dostępna w trybie gościa bez logowania. Konto jest opcjonalne i służy
  wyłącznie synchronizacji (zakupy, własne paczki, ekipy między urządzeniami).
- Funkcje sieciowe MUSZĄ degradować się łagodnie i mieć testy scenariusza offline.

Uzasadnienie: aplikacja jest używana na imprezach o słabym zasięgu, a konieczność rejestracji
zabija konwersję pierwszego uruchomienia.

### V. Język jako dane (i18n)

- Dodanie nowego języka MUSI być możliwe wyłącznie przez dane (słowniki UI, treści, reguły
  odmiany), bez zmian w kodzie i bez wydania aplikacji, jeśli treści pochodzą zdalnie.
- Żaden tekst widoczny dla użytkownika nie może być zahardkodowany w kodzie; wszystkie teksty
  przechodzą przez warstwę i18n z kluczem.
- Treści zadań są lokalizowane per język; tłumaczenie maszynowe uruchamia się jawnie
  i nigdy w aplikacji w trakcie gry.
- Tagi szablonów (`{gracz}`, `{wszyscy}`, …) MUSZĄ być walidowane względem znanego zestawu
  i poprawnie odmieniane w każdym języku.

Uzasadnienie: produkt startuje w całej Europie; język wpisany w kod blokuje skalowanie.

### VI. Neutralna warstwa publiczna i nieinwazyjna monetyzacja

- Nazwa, opisy w sklepach, grafiki, marketing oraz nazwy opcji w UI NIE MOGĄ wymieniać
  alkoholu. Klasyfikacja wiekowa i odpowiedzi w kwestionariuszach sklepów MUSZĄ być zgodne
  z faktyczną zawartością.
- Reklamy NIE MOGĄ pojawiać się w trakcie wyświetlania karty ani działania timera, ani
  przerywać obrotu koła; dozwolone są wyłącznie w naturalnych przerwach.
- Zadania sponsorowane MUSZĄ być wyraźnie oznaczone i podlegać limitom częstotliwości
  konfigurowanym zdalnie.

Uzasadnienie: ryzyko odrzucenia w sklepach oraz utraty reputacji przez reklamę psującą moment
gry przewyższa krótkoterminowy przychód.

### VII. Prywatność i dostępność

- Imiona graczy są danymi osobowymi: domyślnie przechowywane wyłącznie lokalnie, nie trafiają
  do telemetrii ani logów. Użytkownik MUSI móc usunąć wszystkie swoje dane.
- Zbieranie danych, reklamy personalizowane i śledzenie wymagają zgody zgodnej z RODO
  (oraz ATT na iOS); brak zgody oznacza tryb niepersonalizowany, nie blokadę gry.
- UI MUSI zapewniać: duże cele dotykowe, kontrast zgodny z WCAG AA, skalowanie czcionek,
  opcję ograniczenia animacji, znaczenie nieprzekazywane wyłącznie kolorem, etykiety dla
  czytników ekranu.

Uzasadnienie: rynek UE i warunki użycia (ciemno, głośno, telefon na stole) wymagają tego
od pierwszego dnia, a dorabianie zgodności później jest kosztowne.

### VIII. Autonomia agenta AI (AI-first)

- Wszystko, co może wykonać agent AI, wykonuje agent AI: specyfikacja, planowanie,
  implementacja, testy, ręczna weryfikacja aplikacji (np. przeklikanie przez przeglądarkę/MCP),
  tworzenie, walidacja, tłumaczenie i publikacja treści, konfiguracja i wdrożenia.
- Udział człowieka jest ostatecznością, ograniczoną do czynności, których agent nie może
  wykonać technicznie lub prawnie (np. udzielenie dostępu, dane uwierzytelniające, płatności,
  akceptacje w konsolach sklepów, konsultacja prawna, decyzje biznesowe nierozstrzygnięte
  w dokumentacji).
- Gdy agentowi brakuje dostępu, a istnieje serwer MCP lub narzędzie, które go zapewni, agent
  MUSI poprosić człowieka wyłącznie o włączenie/skonfigurowanie tego dostępu, a następnie
  sam dokończyć pracę. Prośba MUSI być konkretna (co, gdzie, dlaczego) i jednorazowa.
- Zamiast akceptacji człowieka publikacja treści przechodzi przez automatyczne bramki:
  walidację tagów i schematu, wykrywanie duplikatów, kontrolę bezpieczeństwa/zgodności
  z zasadą VI oraz zapis pochodzenia (człowiek/AI/import) i wersji umożliwiający cofnięcie.
- Systemy budujemy tak, aby były obsługiwalne przez agenta: API/MCP dla każdej operacji
  panelu, deterministyczne skrypty, czytelne komunikaty błędów.

Uzasadnienie: projekt jest prowadzony z dominującym udziałem agentów; człowiek jest
wąskim gardłem, więc jego czas rezerwujemy dla decyzji, których nie da się zautomatyzować.

## Ograniczenia produktowe i techniczne

- Źródłem wymagań jest `docs/business_description.md`; kolejność i zależności etapów
  wyznacza `docs/sdd-roadmap.md`. Każda specyfikacja MUSI wskazać wykorzystane sekcje źródła.
- Prototyp z `design/` (Next.js/v0) jest wyłącznie referencją wizualną i przepływów, nie
  kodem docelowym; nie kopiujemy go do aplikacji bez spełnienia zasad I–III.
- Stack docelowy jest wybierany w `/speckit-plan` odpowiedniego etapu i MUSI umożliwiać
  spełnienie zasad IV, V i VII (offline, i18n jako dane, dostępność) na iOS i Androidzie.
- Brak sekretów w repozytorium; konfiguracja środowiskowa wyłącznie przez zmienne/sekrety CI.

## Przepływ pracy i bramki jakości

- Każdy przyrost przechodzi cykl Spec Kit: specify → clarify → plan → tasks → implement.
  `plan.md` MUSI zawierać „Constitution Check” z odniesieniem do każdej zasady.
- Bramki przed scaleniem zmiany: lint i formatowanie bez błędów, typowanie bez błędów,
  pełny zestaw testów zielony, brak zahardkodowanych tekstów UI, brak nieuzasadnionej
  duplikacji, brak komentarzy opisujących *co* robi kod.
- Kryteria akceptacji specyfikacji MUSZĄ zostać zweryfikowane przez agenta na działającej
  aplikacji (automatycznie lub ręcznie przez narzędzia MCP) przed oznaczeniem etapu jako
  ukończonego; bramki roadmapy wymagają dowodów.
- Code review wykonuje agent (np. agent review) przeciw niniejszej konstytucji; człowiek
  recenzuje tylko na własne życzenie.

## Governance

- Konstytucja ma pierwszeństwo przed innymi praktykami i dokumentami projektu. W razie
  konfliktu z dokumentacją obowiązuje konstytucja, a dokumentację należy zaktualizować.
- Zmiany wprowadza się przez `/speckit-constitution`, z raportem wpływu (Sync Impact Report)
  i aktualizacją wersji. Agent może proponować i wprowadzać poprawki; zmiany typu MAJOR
  wymagają potwierdzenia właściciela projektu.
- Wersjonowanie semantyczne: MAJOR — usunięcie lub redefinicja zasady niekompatybilna
  wstecz; MINOR — nowa zasada/sekcja lub istotne rozszerzenie; PATCH — doprecyzowania
  i poprawki redakcyjne.
- Zgodność jest weryfikowana w „Constitution Check” każdego planu, w `/speckit-analyze`
  oraz w review każdej zmiany. Odstępstwa MUSZĄ być udokumentowane w „Complexity Tracking”
  z uzasadnieniem i odrzuconą prostszą alternatywą.

**Version**: 1.0.0 | **Ratified**: 2026-12-12 | **Last Amended**: 2026-12-12
