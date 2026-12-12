# Roadmapa SDD — Spinzy

Każdy numer to jeden przyrost realizowany osobnym cyklem Spec Kit
(`/speckit.specify` → `/speckit.clarify` → `/speckit.plan` → `/speckit.tasks` →
`/speckit.implement`), a nie pojedyncze zadanie z `tasks.md`. Numery i katalogi
są stabilnymi identyfikatorami. O kolejności decydują **zależności** — etapy bez
wzajemnych zależności można prowadzić równolegle (osobne gałęzie / worktree).

Zakres etapów rozwija [opis biznesowy](business_description.md), nie zastępuje go.
Każda specyfikacja musi wskazać wykorzystane sekcje źródła. Prototyp UI z v0
(`design/`) jest referencją wizualną i przepływów, nie kodem docelowym.

## Legenda

- **Zależności (twarde)** — etap nie może wejść w `/speckit.plan`, zanim
  wskazane etapy nie są ukończone (zaimplementowane i zweryfikowane).
- **Zależności (miękkie)** — można specyfikować i planować wcześniej, ale
  integrację/końcowe testy wykonuje się po wskazanych etapach.
- **Równolegle z** — etapy, które mogą być prowadzone w tym samym czasie.
- **Blokery decyzyjne** — pytania otwarte z §6 opisu biznesowego, które trzeba
  rozstrzygnąć najpóźniej w `/speckit.clarify` danego etapu.
- **Bramka** — kryterium wyjścia fazy; nie oznaczaj jej jako spełnionej bez dowodów.

## Etap 000 — Konstytucja projektu (przed wszystkim)

- Polecenie: `/speckit.constitution`.
- Status: ukończony — `.specify/memory/constitution.md` v1.0.0 (2026-12-12).
- Zakres: zasady nienegocjowalne wynikające z dokumentacji: offline-first,
  gra bez konta, i18n jako dane (nowy język bez kodu), neutralna warstwa
  publiczna (brak wzmianek o alkoholu w UI/sklepie), brak reklam na karcie
  i w trakcie timera, autonomia agenta AI (agent publikuje treści po
  automatycznych bramkach, człowiek w ostateczności), jakość i czytelność
  kodu (KISS, DRY), TDD, prywatność
  (imiona graczy lokalnie, RODO), dostępność.
- Zależności: brak. **Blokuje wszystkie etapy.**

## Mapa zależności

```mermaid
flowchart LR
  C[000 Konstytucja] --> S001[001 Fundament aplikacji]
  C --> S002[002 Model treści]
  S002 --> S003[003 Silnik szablonów]
  S001 --> S004[004 Gracze i kategorie]
  S002 --> S004
  S003 --> S005[005 Koło i pętla gry]
  S004 --> S005
  S005 --> S006[006 Timer i zadania trwałe]
  S001 --> S007[007 Ustawienia, audio, a11y]
  S001 --> S008[008 Pierwsze uruchomienie i telemetria]
  S002 --> S009[009 Treść wbudowana MVP]
  S003 --> S009
  S006 --> S010{{010 Walidacja MVP}}
  S007 --> S010
  S008 --> S010
  S009 --> S010

  S002 --> S011[011 Spike backendu/CMS]
  S011 --> S012[012 API treści]
  S012 --> S013[013 Sync treści w aplikacji]
  S010 --> S013
  S012 --> S014[014 Panel: auth, role, audyt]
  S014 --> S015[015 Panel: edytor i workflow]
  S014 --> S016[016 Import/eksport]
  S014 --> S017[017 Serwer MCP]
  S015 --> S018[018 Tłumaczenia maszynowe]
  S013 --> S019{{019 Walidacja fazy 2}}
  S016 --> S019
  S017 --> S019
  S018 --> S019

  S012 --> S020[020 Konta opcjonalne]
  S014 --> S021[021 Zdalna konfiguracja i flagi]
  S008 --> S023[023 Zgody CMP/ATT]
  S013 --> S022[022 Premium i zakupy]
  S021 --> S022
  S021 --> S024[024 Reklamy]
  S022 --> S024
  S023 --> S024
  S020 --> S025[025 Prywatność i dane użytkownika]
  S019 --> S026{{026 Walidacja fazy 3}}
  S022 --> S026
  S024 --> S026
  S025 --> S026
  S026 --> S027[027 Beta i przygotowanie sklepów]
  S027 --> S028{{028 Premiera}}
```

## Ścieżka krytyczna

000 → 002 → 003 → 005 → 006 → 010 → 013 → 022 → 024 → 026 → 027 → 028

Najwięcej czasu zyskasz, startując **011 (spike backendu) równolegle z fazą 1**
oraz zlecając pracę nad treściami (warsztat, 100–150 zadań PL) od fazy 0.

## Strumienie równoległe (skrót)

| Okno | Strumień A (aplikacja) | Strumień B (logika/treść) | Strumień C (backend/panel) | Poza SDD |
| --- | --- | --- | --- | --- |
| Start | 001 | 002 | — | konsultacja prawna, warsztat treści, marka |
| Po 001+002 | 004, 007, 008 | 003 | 011 | pisanie zadań PL |
| Po 003+004 | 005 → 006 | 009 | 012 | tłumaczenie EN startowe |
| Po 010 i 012 | 013 | — | 014 → (015 ‖ 016 ‖ 017) | — |
| Po 014 | 020 ‖ 023 | 018 | 021 | polityka prywatności, regulamin |
| Po 013+021 | 022 → 024 | — | 025 | materiały sklepowe, ASO |
| Koniec | 026 → 027 → 028 | | | |

`‖` = równolegle, `→` = sekwencyjnie.

---

## Faza 0–1 — Fundamenty i MVP gry (offline, bez monetyzacji)

### 001 — Fundament aplikacji mobilnej
Katalog: `specs/001-app-foundation`

- Zakres: wybór i uzasadnienie stacku mobilnego (cross-platform vs natywny),
  szkielet projektu, nawigacja, i18n (PL/EN jako dane), motyw ciemny/jasny
  i tokeny wizualne przeniesione z prototypu v0, lokalny storage, CI, testy.
  Uwzględnić możliwość współdzielenia logiki (003) z panelem admina.
- Zależności: 000.
- Równolegle z: 002, 011 (po wstępnej decyzji o języku logiki współdzielonej).
- Blokery decyzyjne: #8 (zespół i budżet → technologia), #9 (marka — nazwa
  potrzebna do identyfikatora aplikacji, może być robocza).
- Wynik: uruchamialna pusta aplikacja na iOS i Android z przełączaniem języka
  i motywu.
- Źródła: §2.5, §5 Faza 0, §7, `design/`.

### 002 — Model treści i lokalizacji
Katalog: `specs/002-content-model`

- Zakres: wersjonowany schemat (JSON Schema) kategorii, paczek, zadań i wersji
  językowych: typy (pojedyncze, dla wszystkich, timer, trwałe, sponsorowane),
  flagi (18+, intensywność, kary alternatywne), parametry zadań trwałych
  (zakres rund/czas, tekst zakończenia), stabilne ID, pochodzenie (człowiek/AI/
  import), status. Wytyczne pisania treści neutralnych rodzajowo. Jeden schemat
  dla aplikacji, API, importu i MCP.
- Zależności: 000.
- Równolegle z: 001.
- Blokery decyzyjne: #6 (limit 3 zadań trwałych, wygasanie po usunięciu gracza).
- Wynik: schemat + przykładowe dane + walidator schematu z testami.
- Źródła: §2.2–2.4, §3.1 (wspólny schemat pól), §6 (płeć i odmiana).

### 003 — Silnik szablonów i walidacja tagów
Katalog: `specs/003-template-engine`

- Zakres: rozwiązywanie tagów `{gracz}`, `{losowy_gracz}`, `{losowy_gracz_2}`,
  `{nastepny_gracz}`, `{wszyscy}`, `{timer:N}`, `{liczba_graczy}`,
  `{numer_rundy}`, `{sponsor}`; unikalność losowanych osób, przypadki brzegowe
  (za mało graczy), walidacja nieznanych tagów. Czysta biblioteka, współdzielona
  później przez panel (podgląd karty, import, MCP).
- Zależności: 002 (twarda), 001 (miękka — lokalizacja kodu i tooling).
- Równolegle z: 004, 007, 008, 011.
- Wynik: biblioteka z pełnym pokryciem testami jednostkowymi.
- Źródła: §2.4, §3 moduł Treści (walidacja tagów).

### 004 — Gracze i wybór kategorii
Katalog: `specs/004-players-categories`

- Zakres: dodawanie/edycja/usuwanie graczy (min. 2), zapamiętanie ostatniej
  ekipy lokalnie, wybór jednej lub wielu kategorii, oznaczenia Free/Premium/
  18+ (bez logiki zakupów — kategorie premium tylko oznaczone/zablokowane),
  loader paczek wbudowanych.
- Zależności: 001, 002.
- Równolegle z: 003, 007, 008.
- Wynik: przepływ Home → Gracze → Kategorie z trwałym zapisem ekipy.
- Źródła: §2.1 kroki 1–2, §7 ekrany 1–3.

### 005 — Koło i pętla rozgrywki
Katalog: `specs/005-wheel-game-loop`

- Zakres: koło z segmentami graczy i „Wszyscy”, losowanie (z regułami
  sprawiedliwości), dobór zadania z wybranych kategorii bez powtórzeń w sesji,
  karta zadania (pojedyncze, dla wszystkich), akcje Zrobione / Pas / Dalej,
  licznik rund, pauza, zakończenie i podsumowanie, nowa gra tą samą ekipą,
  maszyna stanów gry.
- Zależności: 003, 004.
- Równolegle z: 007, 008, 009, 011, 012.
- Wynik: grywalna pętla end-to-end na danych testowych.
- Źródła: §2.1 kroki 3–5, §7 ekrany 4, 5a, 5d, 7, 8.

### 006 — Zadania z timerem i zadania trwałe
Katalog: `specs/006-timed-ongoing-tasks`

- Zakres: timer na karcie (start/pauza, sygnał końca), zadania trwałe:
  rejestracja, licznik rund/czasu, kolejka zdarzeń zakończenia wyświetlana przed
  kolejnym kręceniem, limit aktywnych, wygasanie po usunięciu gracza, lista
  aktywnych zadań w pauzie, odporność na pauzę/zamknięcie aplikacji.
- Zależności: 005.
- Równolegle z: 007 (końcówka), 009, 012.
- Blokery decyzyjne: #6 (jeśli nie rozstrzygnięte w 002).
- Wynik: deterministyczne testy cyklu życia zadań trwałych i timerów.
- Źródła: §2.2, §2.3, §7 ekrany 5b, 5c, 5e.

### 007 — Ustawienia, dźwięki, haptyka i dostępność
Katalog: `specs/007-settings-audio-a11y`

- Zakres: ekran ustawień (język, motyw, głośność, muzyka, wibracje, czas obrotu,
  poziom ostrości, filtr 18+, przełącznik „kary alternatywne”), serwis audio
  i haptyki (tick, stop, fanfara, koniec timera; tryb cichy, wyłącznik
  globalny), dostępność (skalowanie czcionek, kontrast, ograniczenie animacji,
  cele dotykowe). Pozycje konta/zakupów/zgód reklamowych jako placeholdery.
- Zależności: 001 (twarda), 005 i 006 (miękka — podpięcie dźwięków do gry).
- Równolegle z: 003, 004, 005, 006, 008.
- Wynik: ustawienia trwałe i respektowane przez grę; filtr treści działa.
- Źródła: §2.5 (Ustawienia, Dźwięki, Dostępność), §7 ekran 9.

### 008 — Pierwsze uruchomienie, zgody podstawowe i telemetria
Katalog: `specs/008-first-launch-telemetry`

- Zakres: bramka 18+, zgoda prywatności, notka o odpowiedzialnej grze,
  anonimowa analityka zdarzeń (start gry, kategorie, liczba graczy, długość
  sesji, porzucone karty) z poszanowaniem zgód, raportowanie crashy.
- Zależności: 001.
- Równolegle z: 003–007.
- Blokery decyzyjne: wstępna opinia prawna (RODO, klasyfikacja wiekowa) — poza SDD.
- Wynik: zdarzenia widoczne w narzędziu analitycznym tylko po zgodzie.
- Źródła: §2.5 (Zdarzenia analityczne), §4.5, §7 ekran 11.

### 009 — Treść wbudowana MVP
Katalog: `specs/009-bundled-content`

- Zakres: 3–5 paczek bazowych PL i EN zgodnych ze schematem 002, walidowanych
  silnikiem 003 w CI (tagi, długości, timery, duplikaty), wariant „kary
  alternatywne”, przegląd bezpieczeństwa treści.
- Zależności: 002, 003.
- Równolegle z: 004–008. Samo pisanie treści zaczyna się w fazie 0 (poza SDD).
- Blokery decyzyjne: #2 (liczba zadań na język, kto weryfikuje EN).
- Wynik: paczki w aplikacji, raport walidacji bez błędów.
- Źródła: §2.2, §4.5 (bezpieczeństwo uczestników), §5 Faza 0 (warsztat treści).

### 010 — Walidacja MVP (bramka fazy 1)
Katalog: `specs/010-mvp-validation`

- Zakres: 10 sesji testowych przy stole, ankieta zabawy, testy dostępności
  i offline, poprawki wynikające z pomiarów.
- Zależności: 005–009.
- Bramka: brak błędów krytycznych w 10 sesjach, ocena zabawy ≥ 4/5, zadania
  trwałe i timery bez błędów. Bez testerów bramka pozostaje otwarta.
- Źródła: §5 Faza 1 (Wyjście).

## Faza 2 — Backend, panel admina i treści zdalne

### 011 — Spike backendu, CMS i hostingu
Katalog: `specs/011-backend-spike`

- Zakres: porównanie opcji (BaaS vs własne API, CMS gotowy vs własny panel),
  auth adminów, hosting w UE, koszty, eksport danych, środowiska; mały PoC
  publikacji paczki zgodnej z 002.
- Zależności: 002.
- Równolegle z: **całą fazą 1 (003–009)**.
- Blokery decyzyjne: #8 (zespół i budżet), #4 (MCP lokalny czy zdalny z OAuth).
- Wynik: uzasadniona decyzja (ADR) i działający PoC lub jawny blocker.
- Źródła: §3, §5 Faza 0 i 2.

### 012 — Backend i API treści
Katalog: `specs/012-content-api`

- Zakres: kategorie, paczki, zadania, wersje językowe, statusy workflow
  (szkic, przegląd, opublikowane, wycofane), wersjonowanie i publikacja
  zestawów treści, endpoint do pobierania treści przez aplikację.
- Zależności: 011.
- Równolegle z: 005–010.
- Wynik: API z testami kontraktowymi zgodnymi ze schematem 002.
- Źródła: §3 moduły 1–4, §5 Faza 2.

### 013 — Synchronizacja treści w aplikacji
Katalog: `specs/013-content-sync`

- Zakres: pobieranie opublikowanych paczek, cache offline, wersjonowanie,
  fallback do paczek wbudowanych, okna czasowe (sezonowe), dostępność języka
  zależna od odsetka zweryfikowanych treści.
- Zależności: 012, 010.
- Równolegle z: 014–018.
- Wynik: nowa paczka z API pojawia się w aplikacji bez aktualizacji sklepu;
  gra działa bez sieci.
- Źródła: §2.5 (Offline-first), §3.1 (zweryfikowany język), §5 Faza 2 (Wyjście).

### 014 — Panel admina: dostęp, role i audyt
Katalog: `specs/014-admin-access`

- Zakres: szkielet panelu (sidebar, motyw), logowanie, role (administrator,
  redaktor, tłumacz, agent-redaktor; partner później), log audytowy z
  oznaczeniem działań AI, tokeny o ograniczonych uprawnieniach.
- Zależności: 012.
- Równolegle z: 013.
- Wynik: panel z kontrolą dostępu i audytem, testy uprawnień.
- Źródła: §3 moduł 8, §3.1 (MCP — tokeny i audyt), §7 prompt panelu.

### 015 — Panel: edytor treści, podgląd i workflow
Katalog: `specs/015-admin-content-editor`

- Zakres: CRUD kategorii, zadań i paczek, wersje językowe obok siebie, pasek
  tagów, podgląd karty z przykładowymi imionami (silnik 003), walidacja,
  workflow i harmonogram publikacji, historia zmian, moduł języków
  (kompletność, dodanie języka), przypisanie paczek do planów i okien czasowych.
- Zależności: 014, 003.
- Równolegle z: 016, 017, 020, 021.
- Wynik: agent AI lub redaktor publikuje paczkę bez programisty.
- Źródła: §3 moduły 1–4, §7 prompt panelu.

### 016 — Import i eksport treści
Katalog: `specs/016-content-import-export`

- Zakres: CSV/JSON (opcjonalnie XLSX), dry-run z raportem błędów i zmian,
  aktualizacja po stabilnym ID, import zawsze jako szkice, eksport całości /
  paczki / brakujących tłumaczeń i ponowny import.
- Zależności: 014 (i 012).
- Równolegle z: 015, 017.
- Wynik: pętla eksport → edycja zewnętrzna → import bez utraty danych.
- Źródła: §3.1 (Import i eksport).

### 017 — Serwer MCP panelu
Katalog: `specs/017-admin-mcp`

- Zakres: narzędzia (lista kategorii, wyszukiwanie i duplikaty, tworzenie
  szkiców pojedynczo/hurtowo, walidacja, podgląd karty, brakujące tłumaczenia,
  zapis tłumaczenia, eksport paczki), zasoby (przewodnik stylu, tagi, schemat),
  publikacja po automatycznych bramkach (walidacja, duplikaty, bezpieczeństwo)
  z wersjonowaniem i wycofaniem, limity zapytań, ochrona przed prompt injection
  z treści.
- Zależności: 014 (i 012); miękka: 016 (wspólna logika walidacji/importu).
- Równolegle z: 015, 016.
- Blokery decyzyjne: #4 (agenci, lokalnie vs zdalnie z OAuth).
- Wynik: agent AI tworzy, weryfikuje i publikuje treści bez udziału człowieka.
- Źródła: §3.1 (Serwer MCP).

### 018 — Tłumaczenia maszynowe i weryfikacja
Katalog: `specs/018-machine-translation`

- Zakres: jawne uruchamianie tłumaczenia (panel i MCP), szkic oznaczony
  dostawcą/modelem, kontrola tagów, timerów, długości i glosariusza,
  automatyczna weryfikacja (agent-recenzent) z opcjonalnym przeglądem
  człowieka, status weryfikacji języka.
- Zależności: 015; miękka: 017 (narzędzie MCP).
- Równolegle z: 016, 020, 021.
- Blokery decyzyjne: #3 (dostawca i glosariusz marki).
- Wynik: agent AI (lub tłumacz) uzupełnia język bez udziału programisty.
- Źródła: §3.1 (Treści AI i tłumaczenia).

### 019 — Walidacja fazy 2 i migracja treści startowej
Katalog: `specs/019-content-pipeline-validation`

- Zakres: przeniesienie zestawu startowego PL/EN przez pipeline (import, MCP,
  tłumaczenia, przegląd, publikacja), test end-to-end publikacja → aplikacja.
- Zależności: 013, 015–018.
- Bramka: paczka opublikowana z panelu pojawia się w aplikacji bez aktualizacji
  sklepu; agent AI uzupełnia i publikuje język bez programisty i bez
  akceptacji człowieka.
- Źródła: §5 Faza 2 (Wyjście).

## Faza 3 — Konta, Premium i monetyzacja

### 020 — Konta opcjonalne i synchronizacja
Katalog: `specs/020-optional-accounts`

- Zakres: logowanie Apple, Google, e-mail; tryb gościa jako pełnoprawny;
  synchronizacja zapisanych ekip; łączenie z istniejącymi danymi lokalnymi.
- Zależności: 012 (backend), 011.
- Równolegle z: 015–018, 021, 023.
- Wynik: ekipy i (później) uprawnienia przenoszą się między urządzeniami.
- Źródła: §2.5 (Logowanie), §5 Faza 3.

### 021 — Zdalna konfiguracja i feature flagi
Katalog: `specs/021-remote-config`

- Zakres: flagi i parametry sterowane z panelu (częstotliwość reklam, limity,
  oferty sezonowe, warianty paywalla), bezpieczne wartości domyślne offline.
- Zależności: 014 (i 012).
- Równolegle z: 015–018, 020, 023.
- Wynik: zmiana w panelu zmienia zachowanie aplikacji bez wydania.
- Źródła: §3 moduł 6, §4.3 krok 4, §5 Faza 3.

### 022 — Premium, subskrypcje i płatne paczki
Katalog: `specs/022-premium-purchases`

- Zakres: plany subskrypcji, okres próbny, paywall, płatne paczki (IAP),
  odblokowanie kategorii, przywracanie zakupów, weryfikacja uprawnień po
  stronie serwera, ceny w wielu walutach, zgodność z politykami sklepów i
  prawem konsumenckim UE, ścieżka konwersji (bez pop-upów w grze).
- Zależności: 013, 021; miękka: 020 (synchronizacja między urządzeniami).
- Równolegle z: 023, 025.
- Blokery decyzyjne: #1 (plany, trial, lifetime).
- Wynik: poprawny zakup, anulowanie i przywrócenie na iOS i Android (sandbox).
- Źródła: §4.2 Filar A i C (płatne paczki), §4.3, §7 ekran 10.

### 023 — Zgody reklamowe (CMP/UMP, ATT)
Katalog: `specs/023-ad-consents`

- Zakres: CMP zgodny z RODO, ATT na iOS, tryb reklam niepersonalizowanych,
  zarządzanie zgodami w ustawieniach, spójność ze zgodami z 008.
- Zależności: 008.
- Równolegle z: 020–022.
- Blokery decyzyjne: opinia prawna dot. rynków europejskich — poza SDD.
- Wynik: żadne SDK reklamowe nie startuje przed właściwą zgodą.
- Źródła: §4.2 Filar B (Zgody), §4.5.

### 024 — Reklamy
Katalog: `specs/024-ads`

- Zakres: baner na ekranach nie-gry, interstitial co N losowań po zamknięciu
  karty (nie w trakcie timera, nie w pierwszych 3 min, limit na sesję),
  rewarded video odblokowujące kategorię na sesję, brak reklam w Premium,
  parametry z 021.
- Zależności: 021, 022, 023 (oraz 005/006 — reguły „nigdy na karcie”).
- Równolegle z: 025.
- Wynik: testy automatyczne reguł wyświetlania; zero reklam na karcie i timerze.
- Źródła: §4.1, §4.2 Filar B, §7 ekran 6.

### 025 — Prywatność i dane użytkownika
Katalog: `specs/025-privacy-data-rights`

- Zakres: usunięcie konta i danych, eksport danych, polityka prywatności
  i regulamin w aplikacji, retencja danych, formularz kontaktu/wsparcia.
- Zależności: 020.
- Równolegle z: 022–024.
- Wynik: spełnione wymogi RODO i sklepów dot. usuwania konta.
- Źródła: §2.5 (Ustawienia), §4.5 (Prywatność), §5 Faza 4.

### 026 — Walidacja fazy 3 (bramka)
Katalog: `specs/026-monetization-validation`

- Zakres: przegląd zgodności z politykami Apple/Google, testy przepływów zakupu
  na obu platformach, audyt reguł reklam, regresja offline i dostępności.
- Zależności: 019, 022, 024, 025.
- Bramka: poprawny zakup na obu platformach, zgodność z politykami, brak reklam
  w trakcie karty i timera.
- Źródła: §5 Faza 3 (Wyjście).

## Faza 4 — Beta i premiera

### 027 — Beta zamknięta i przygotowanie sklepów
Katalog: `specs/027-beta-store-readiness`

- Zakres: TestFlight i testy zamknięte Google Play, monitoring (crash,
  wydajność, analityka), pipeline wydań, materiały sklepowe PL/EN i ASO bez
  wzmianek o alkoholu, rzetelna klasyfikacja wiekowa, plan reakcji na odrzucenia.
- Zależności: 026.
- Blokery decyzyjne: #9 (marka) — najpóźniej tutaj.
- Wynik: build zaakceptowany w obu sklepach do testów, raport z bety.
- Źródła: §4.5, §5 Faza 4.

### 028 — Premiera (bramka)
Katalog: `specs/028-launch`

- Zakres: publikacja produkcyjna, pierwszy raport tygodniowy metryk (§4.4).
- Zależności: 027.
- Bramka: aplikacja opublikowana w Google Play i App Store.
- Źródła: §4.4, §5 Faza 4 (Wyjście).

## Faza 5 — Wzrost (backlog, kolejność wg danych)

Etapy niezależne od siebie — wszystkie wymagają 028, można je prowadzić
równolegle. Numeruj w chwili rozpoczęcia.

| Pomysł | Twarde zależności | Uwagi |
| --- | --- | --- |
| Nowe języki (DE, ES, UK…) | 018, 019 | Głównie operacyjne; spec tylko jeśli wymaga zmian w kodzie |
| Zadania sponsorowane i kampanie | 012, 015, 024 | Pytanie #7 (dostęp partnerów); alkohol — tylko po opinii prawnej |
| Panel partnera | sponsorowane, 014 | Rola „partner” z ograniczonym widokiem |
| Własne zadania użytkownika (Premium) | 022, 020, 003 | UGC prywatne, bez publikacji |
| Płeć gracza i odmiana | 003, 002 | Zmiana schematu — wymaga migracji treści |
| Paczki i oferty sezonowe | 015, 021, 022 | Głównie konfiguracja w panelu |
| Nowe tryby (turniej, karty chaosu) | 005, 006 | Po analizie popytu |
| Gra zdalna (każdy na swoim telefonie) | 020, 012 | Pytanie #5; duży zakres — osobny spike |
| Eksperymenty A/B | 021, 008 | Ceny, reklamy, paywall |

## Prace poza SDD (równoległe, ale blokujące bramki)

| Praca | Start | Potrzebne najpóźniej przed |
| --- | --- | --- |
| Rozstrzygnięcie pytań #6, #8 | od razu | 001, 002 |
| Konsultacja prawna (alkohol, reklama, RODO, wiek) | faza 0 | 008, 023, 027 |
| Warsztat treści, przewodnik stylu, 100–150 zadań PL | faza 0 | 009 |
| Weryfikacja wersji EN (pytanie #2) | faza 1 | 009, 010 |
| Testy prototypu v0 na 5–8 osobach | faza 0 | 004, 005 |
| Nazwa i marka (pytanie #9) | faza 0 | 001 (robocza), 027 (finalna) |
| Konta deweloperskie Apple/Google, umowy płatnicze | faza 2 | 022 |
| Polityka prywatności, regulamin | faza 2 | 025, 027 |
