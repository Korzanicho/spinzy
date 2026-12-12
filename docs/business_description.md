# Imprezowa aplikacja – opis biznesowy, monetyzacja, roadmapa i prompt do v0

*Dokument wejściowy do Spec Kit. Wersja robocza 0.1, 11.12.2026.*

## 1. Wizja i pozycjonowanie

**Jedno zdanie:** mobilna gra imprezowa, w której koło losuje osobę (lub „wszystkich”) i przydziela jej zadanie, pytanie albo wyzwanie – z gotowymi paczkami treści, lokalizacją na wiele języków i zdalnie zarządzaną zawartością.

**Problem:** na imprezie wymyślanie zabaw i pytań zabija tempo. Istniejące aplikacje mają zwykle statyczną, jednorodną listę kart, słabą lokalizację i brak mechaniki „zadania z konsekwencjami w czasie”.

**Wyróżniki (to, co ma nas odróżniać):**

- **Koło losujące osobę lub „wszystkich”** – zamiast przewijania kart, co daje element napięcia i jest dobre w trybie „pokaż na stole”.
- **Zadania trwałe (z opóźnionym końcem)** – np. „od teraz przed napiciem pomachaj do innego gracza”, a po kilku rundach aplikacja sama wraca z „Adrian, możesz już przestać”. Mało aplikacji to robi, a bardzo ożywia grę.
- **Szablony i tagi** – treści z `{gracz}`, `{losowy_gracz}`, `{timer}` itd., więc jedna treść działa dla każdej ekipy.
- **Panel admina i treści zdalne** – nowe zadania, paczki sezonowe (Sylwester, wesele, wieczór kawalerski) bez aktualizacji w sklepie.
- **Wielojęzyczność od dnia 1** (PL, EN, kolejne łatwo dodawane).

**Grupa docelowa:** osoby 18–35 lat, imprezy domowe, pre-party, wyjazdy, wieczory ze znajomymi. Użytkownik jest głównie na jednym telefonie przekazywanym lub położonym na stole, często w słabym świetle i przy głośnej muzyce – stąd duże elementy UI, ciemny motyw i czytelne dźwięki.

**Model użycia:** jedna osoba (host) trzyma telefon, reszta gra. Konto nie jest potrzebne do zagrania – to kluczowe dla konwersji pierwszego uruchomienia.

## 2. Zakres produktu (konceptualnie)

### 2.1. Przebieg gry

1. **Dodanie graczy** – imiona, min. 2 osoby, edytowalna lista, zapamiętanie ostatniej ekipy.
2. **Wybór kategorii** (jedna lub kilka) – np. Podstawowe, Śmieszne, Odważne, Pary, Wspomnienia; część płatna lub sponsorowana.
3. **Rozgrywka** – koło kręci się i zatrzymuje na graczu albo na „Wszyscy”. Następnie karta z **nazwą zadania** (np. „Nocne gastro”) i **treścią** z wstawionym imieniem.
4. **Akcje na karcie** – „Zrobione”, „Piję / pas”, „Dalej”; opcjonalnie timer.
5. **Zakończenie / pauza** – podsumowanie, wznowienie, nowa gra z tą samą ekipą.

### 2.2. Typy zadań (model treści)

| Typ | Opis | Przykład |
| --- | --- | --- |
| Pojedyncze (na osobę) | Jednorazowe pytanie lub zadanie | „{gracz}, jeśli nigdy nie podzieliłeś się kebabem…” |
| Trwałe (z opóźnionym końcem) | Zadanie działa przez kilka rund, potem aplikacja ogłasza koniec | „{gracz}, od teraz przed napiciem pomachaj do któregoś z graczy” |
| Dla wszystkich | Wszyscy wykonują, bez wskazanej osoby | „Każdy po kolei wymienia markę auta. Kto się zetnie – pije” |
| Z timerem | Odliczanie widoczne na ekranie, z dźwiękiem końca | „{gracz}, komplementuj {losowy\_gracz} przez {timer:30} s” |
| Sponsorowane | Oznaczone zadanie partnera (patrz sekcja 5) | „Przerwa na zamówienie – pierwszy, kto otworzy aplikację X…” |

### 2.3. Zadania trwałe – proponowany model

Admin przy tworzeniu zadania zaznacza „zadanie trwałe” i definiuje **zdarzenie zakończenia**:

- **Kiedy:** po N kolejnych losowaniach (stałe lub zakres, np. 5–10) albo po czasie (np. 15 min).
- **Tekst zakończenia:** osobny szablon, np. „{gracz}, nie musisz już machać”.
- **Zachowanie:** po osiągnięciu progu zdarzenie trafia do kolejki i wyświetla się **przed następnym zakręceniem koła** (jako karta „Koniec zadania”).
- **Ochrona spójności:** jeśli gracz zostanie usunięty z gry, zadanie wygasa; limit jednoczesnych aktywnych zadań trwałych (np. maks. 3), żeby nie powstał chaos; widoczna lista „aktywne zadania” w menu.

### 2.4. Szablony i tagi (propozycja zestawu)

- `{gracz}` – wylosowana osoba.
- `{losowy_gracz}` – inna losowa osoba (inna niż `{gracz}`); `{losowy_gracz_2}` – kolejna, unikalna.
- `{nastepny_gracz}` – kolejna osoba w kolejności.
- `{wszyscy}` – wstawka „wszyscy/wszyscy gracze” z poprawną odmianą w danym języku.
- `{timer:30}` – timer w sekundach (aplikacja wyświetla odliczanie).
- `{liczba_graczy}`, `{numer_rundy}` – dane pomocnicze.
- `{sponsor}` – nazwa partnera przy zadaniach sponsorowanych.

**Uwaga lokalizacyjna (ważna dla Spec Kit):** w polskim imiona i czasowniki się odmieniają („komplementuj Adriana”, „Adrian, napij się / Ania, napij się” – rodzaj). Trzeba zdecydować, czy: (a) treści piszemy neutralnie rodzajowo, (b) dodajemy pole płci gracza i warianty `{gracz|m|f}`, czy (c) dopuszczamy odmianę przypadków (wołacz/biernik) przez osobne tagi, np. `{gracz:voc}`, `{gracz:acc}`. Rekomendacja na MVP: **(a) plus opcjonalna płeć jako pole w v1.1** – najprostsze.

### 2.5. Wymagania przekrojowe

- **Języki:** PL i EN na start, architektura i18n pozwalająca dodać język przez dane (nie przez kod). Treści zadań są lokalizowane per język, a nie tłumaczone automatycznie w locie – bo humor tłumaczy się źle.
- **Logowanie:** opcjonalne. Tryb gościa pełnoprawny. Konto (Apple, Google, e-mail) potrzebne dopiero do synchronizacji zakupów, własnych paczek i zapisu ekip między urządzeniami. Jeśli oferujemy logowanie społecznościowe na iOS, Apple wymaga też „Zaloguj się przez Apple”.
- **Ustawienia:** język, motyw (ciemny/jasny), dźwięki i muzyka, wibracje, głośność, czas obrotu koła, poziom „ostrości” treści (łagodne / standard / odważne), wybór kategorii, filtr treści 18+, zarządzanie zgodami (RODO, reklamy), przywracanie zakupów, usunięcie konta i danych.
- **Dźwięki i haptyka:** kręcenie koła (tick), zatrzymanie, fanfara dla „Wszyscy”, sygnał końca timera, kliknięcia UI; wibracje przy zatrzymaniu koła. Szanować tryb cichy; wyłącznik globalny.
- **Offline-first:** gra musi działać bez internetu (wbudowana paczka bazowa + cache treści pobranych zdalnie).
- **Dostępność:** duże cele dotykowe, kontrast, skalowanie czcionek, opcja ograniczenia animacji, nie opieranie znaczenia wyłącznie na kolorze.
- **Zdarzenia analityczne** (anonimowe): start gry, wybrane kategorie, liczba graczy, długość sesji, porzucone karty, konwersje paywalla.

## 3. Panel administracyjny (osobna aplikacja)

Cel: zarządzanie treścią i biznesem bez wypuszczania nowej wersji aplikacji.

**Moduły:**

1. **Treści:** CRUD kategorii i zadań; wersje językowe obok siebie; typ zadania; flagi (18+, sponsorowane, trwałe, z timerem); podgląd karty z przykładowymi imionami; walidacja tagów (np. ostrzeżenie o nieznanym `{tagu}`).
2. **Workflow:** statusy (szkic, do przeglądu, opublikowane, wycofane), harmonogram publikacji, historia zmian.
3. **Paczki (packs):** grupowanie kategorii, przypisanie do planu (free / premium / płatna paczka / sponsorowana), okna czasowe (sezonowe).
4. **Języki:** lista dostępnych języków, status kompletności tłumaczeń, dodawanie nowego języka.
5. **Sponsorzy i kampanie:** partnerzy, zadania sponsorowane, limity wyświetleń, targetowanie (język/kraj), raport wyświetleń.
6. **Monetyzacja:** konfiguracja częstotliwości reklam, zdalne feature flagi, ceny i oferty (np. promocje na Sylwestra).
7. **Analityka:** zasięg zadań (które „siadają”, które są pomijane), retencja, przychód.
8. **Użytkownicy admina i role:** administrator, redaktor, tłumacz, partner (ograniczony widok własnych kampanii); log audytowy.
9. **Moderacja:** jeśli w przyszłości pojawią się treści użytkowników – kolejka zgłoszeń.

### 3.1. Import/eksport, MCP i tłumaczenia

Treści powstają głównie z pomocą AI, więc panel ma trzy mechanizmy wejścia, a publikacja następuje po przejściu automatycznych bramek jakości – bez wymaganej akceptacji człowieka (zgodnie z zasadą VIII konstytucji: człowiek interweniuje w ostateczności, może wstrzymać lub wycofać treść).

**Import i eksport z pliku**

- Formaty: CSV i JSON (opcjonalnie XLSX). Wspólny schemat pól: stabilny identyfikator, kategoria, typ, język, tytuł, treść, tagi, flagi (18+, sponsorowane, trwałe, timer), parametry zadania trwałego (zakres rund, tekst zakończenia), status, źródło.
- Import działa w trybie próbnym (dry-run): raport błędów i zmian przed zapisem (nieznane tagi, puste tłumaczenia, duplikaty, przekroczone długości).
- Import aktualizuje po stabilnym identyfikatorze i tworzy szkice; publikacja następuje dopiero po przejściu automatycznych bramek jakości.
- Eksport całości, jednej paczki lub samych brakujących tłumaczeń (do pracy poza panelem), z możliwością ponownego importu.

**Serwer MCP panelu**

- Panel udostępnia serwer MCP, aby agent AI mógł pracować na treściach bez ręcznego kopiowania plików.
- Narzędzia (propozycja): lista kategorii, wyszukiwanie zadań i podobnych duplikatów, tworzenie szkiców pojedynczo i hurtowo, walidacja zadania, podgląd karty, lista brakujących tłumaczeń, zapis tłumaczenia jako szkicu, eksport paczki. Zasoby: przewodnik stylu, lista tagów, schemat treści.
- Agent ma pełny cykl pracy: tworzy szkice, uruchamia automatyczne bramki jakości i publikuje treści, które je przeszły. Każda publikacja jest wersjonowana i możliwa do szybkiego wycofania.
- Dostęp przez tokeny o ograniczonych uprawnieniach (rola „agent-redaktor”), limity zapytań, wpisy w logu audytowym oznaczone jako AI. Treści odczytywane przez agenta są danymi, nie poleceniami.

**Treści AI i tłumaczenia**

- Każde zadanie ma pole pochodzenia (człowiek, AI, import) i status przeglądu; do publikacji wymagane jest przejście automatycznych bramek (walidacja schematu i tagów, wykrywanie duplikatów, kontrola bezpieczeństwa i neutralnej warstwy publicznej). Akceptacja redaktora jest opcjonalna.
- Tłumaczenie maszynowe uruchamia się jawnie (przycisk lub narzędzie MCP), nigdy automatycznie przy zapisie ani w aplikacji w trakcie gry.
- Wynik zapisuje się jako szkic oznaczony „tłumaczenie maszynowe” (z nazwą dostawcy lub modelu), obok oryginału.
- Automatyczna kontrola: te same tagi i ten sam czas timera co w źródle, limit długości, glosariusz marki.
- Język uznaje się za zweryfikowany po przejściu automatycznej weryfikacji (kontrola tagów, długości i glosariusza oraz ocena jakości przez agenta-recenzenta); pojawia się w aplikacji, gdy wymagany odsetek treści ma ten status.
- Tłumaczenie ma adaptować żart i idiomy, nie tylko słowa; wersja polska pozostaje wzorcem.

## 4. Plan biznesowy i monetyzacja

### 4.1. Zasada nadrzędna

Gra imprezowa jest używana **w grupie, krótko i impulsywnie**. Reklama, która przerywa moment śmiechu albo hamuje koło, kosztuje reputację. Dlatego: monetyzacja musi być **przewidywalna, nieinwazyjna w trakcie karty** i „naturalnie” wpleciona tam, gdzie i tak jest przerwa.

### 4.2. Model: freemium z trzema filarami

**Filar A – Premium (główny cel konwersji)**

- Subskrypcja (plany do ustalenia: tygodniowy, miesięczny, roczny; okres próbny 3–7 dni): usuwa reklamy, odblokowuje wszystkie paczki standardowe, własne zadania i zapisane ekipy.
- Subskrypcja wymaga stałej wartości: nowe paczki co miesiąc, zestawy sezonowe i regularne odświeżanie treści (stąd nacisk na pipeline AI i panel w fazie 2).
- Ryzyko: gry imprezowe używane są epizodycznie, więc churn bywa wysoki. Do przetestowania obok subskrypcji: zakup jednorazowy („lifetime”) lub tańszy plan na weekend albo sezon.
- Hipotezy cenowe do testów (nie rekomendacja): ok. 9–19 zł miesięcznie, 49–99 zł rocznie; ostateczne ceny zależą od testów A/B i lokalnych rynków europejskich.
- Zgodność: jasna prezentacja ceny i odnowienia, łatwe anulowanie i przywracanie zakupów, zgodnie z zasadami Apple/Google i prawem konsumenckim UE.

**Filar B – Reklamy (monetyzacja wersji darmowej)**

- **Baner** na ekranach nie-gry (lista graczy, wybór kategorii) – nigdy na karcie zadania.
- **Interstitial** co N losowań (np. co 8–10) **po zamknięciu karty**, nigdy w trakcie timera, nigdy w ciągu pierwszych 3 minut sesji. Limit na sesję.
- **Rewarded video:** „obejrzyj reklamę, odblokuj płatną kategorię na tę sesję”. To zwykle najlepszy kompromis UX/przychód dla gier casualowych.
- Zgody: RODO (UMP/CMP), na iOS App Tracking Transparency; tryb reklam niepersonalizowanych jako fallback. Wersja dla rynków z surowymi przepisami wymaga weryfikacji prawnej.

**Filar C – Treści sponsorowane i płatne paczki**

- **Zadania sponsorowane** (native): wyraźnie oznaczone („Partner”), wpleciona w gamę normalnych zadań, nie częściej niż co \~15 losowań, z możliwością wyłączenia w Premium. Dobrzy partnerzy: dostawy jedzenia, przekąski, napoje bezalkoholowe i energetyczne, taksówki/hulajnogi, streaming, gry planszowe.
- **Alkohol jako sponsor:** to oczywista nisza, ale z dużym ryzykiem regulacyjnym (reklama alkoholu bywa ograniczona lub zakazana, różnie w poszczególnych krajach i w sklepach z aplikacjami) – **do konsultacji z prawnikiem przed jakąkolwiek umową**. Rekomendacja: nie opierać na tym modelu biznesowym.
- **Płatne paczki tematyczne** (IAP jednorazowe, np. 7,99–9,99 zł): wieczór panieński/kawalerski, para, wyjazd, Sylwester, hardcore.
- **Własne zadania użytkownika** jako element Premium (UGC prywatne, bez publicznego udostępniania na starcie, aby uniknąć moderacji).

### 4.3. Ścieżka konwersji

1. Pierwsze uruchomienie: zero ścian, zero logowania; ekipa gra w 30 sekund.
2. Po 2–3 sesjach: delikatna wzmianka o Premium w menu (bez pop-upu w trakcie gry).
3. Przy próbie wejścia w kategorię premium: wybór „odblokuj na sesję przez reklamę” lub „kup Premium”.
4. Sezonowe oferty (Sylwester, wakacje, studniówki) sterowane z panelu admina.

### 4.4. Przychód i metryki (do ustalenia po pierwszych danych)

- Aktywni użytkownicy: DAU/WAU/MAU, sesje na tydzień (impreza ≈ weekend – oczekujemy szczytu w piątek–sobotę).
- Konwersja do Premium, ARPDAU z reklam, eCPM, odsetek rewarded video.
- Retencja D1/D7/D30 (dla gier imprezowych D30 jest zwykle niska – ważniejsza jest **retencja „weekendowa”**).
- Rating w sklepach, liczba zgłoszeń treści, udział zadań sponsorowanych w sesji.

### 4.5. Ryzyka biznesowe i prawne

- **Alkohol i warstwa publiczna:** produkt jest alkoholowy w zamyśle, ale nazwa, opisy w sklepach, grafiki i marketing alkoholu nie wymieniają. Zasady sklepów wymagają, aby metadane i ocena wiekowa odpowiadały faktycznej zawartości, więc ocena 17+/18+ i odpowiedzi w kwestionariuszach muszą być rzetelne. Rozbieżność opisu z treścią grozi odrzuceniem lub zdjęciem aplikacji. Przed premierą w skali europejskiej: konsultacja prawna (przepisy o reklamie i promocji alkoholu różnią się między krajami).
- **Kary alternatywne:** tryb, w którym zamiast picia pojawiają się zadania i punkty (kierowcy, osoby niepijące, szersza grupa odbiorców).
- **Treści 18+ i odważne:** wyraźne oznaczenie, domyślnie wyłączone, włączane świadomie.
- **Bezpieczeństwo uczestników:** zadania nie mogą zachęcać do niebezpiecznych czynów, upokarzania ani nacisku na picie; automatyczna kontrola bezpieczeństwa przed publikacją (agent-recenzent), z możliwością wycofania treści przez człowieka.
- **Treści generowane przez AI:** ryzyko powtórzeń, niskiej jakości i treści nieodpowiednich; stąd obowiązkowe automatyczne bramki przed publikacją: wykrywanie duplikatów, kontrola jakości i bezpieczeństwa, a także wersjonowanie i szybkie wycofanie.
- **Prywatność i prawo UE:** imiona graczy to dane osobowe, domyślnie przechowywane lokalnie; RODO, zgody na reklamy, polityka prywatności, usuwanie danych, prawo konsumenckie dla subskrypcji. Sprawdzić też wymogi dostępności dla aplikacji konsumenckich w UE.
- **Zasady sklepów i konkurencja:** Apple i Google mają własne wymogi dla zakupów, subskrypcji, reklam i danych; rynek jest zatłoczony, więc kluczem będzie jakość treści, tempo wydawania paczek i UX koła.

## 5. Roadmapa

Poniżej proponowany podział na fazy. Każda ma cel, zakres i kryteria wyjścia, aby łatwo przekładać je na kolejne specyfikacje w Spec Kit.

### Faza 0 – Discovery i fundamenty (2–3 tyg.)

**Cel:** uniknąć kosztownych decyzji na końcu.

- Decyzje: technologia mobilna (cross-platform vs natywna), backend i CMS, hosting, model danych treści i tłumaczeń.
- Decyzje o odmianie przez przypadki i rodzaj (patrz 2.4).
- Konsultacja prawna: alkohol, reklama, RODO, klasyfikacja wiekowa.
- Warsztat treści: styl tekstów, tonacja, 100–150 zadań w PL jako zestaw startowy.
- Prototypy UI (v0) i testy na 5–8 osobach przy stole.
- **Wyjście:** zatwierdzony zakres MVP, stack, model treści, prototyp UI.

### Faza 1 – MVP gry (offline, bez monetyzacji) (6–8 tyg.)

**Zakres:**

- Dodawanie i edycja graczy, zapamiętanie ostatniej ekipy.
- Wybór kategorii, 3–5 paczek bazowych w PL i EN (wbudowane w aplikację).
- Koło, losowanie osoby/„Wszyscy”, karta zadania z szablonami i tagami.
- Typy: pojedyncze, dla wszystkich, z timerem, **trwałe** (z zakończeniem).
- Dźwięki, wibracje, ustawienia, wybór języka, motyw ciemny.
- Tryb „kary alternatywne” (zadania i punkty zamiast picia) jako przełącznik treści.
- Brak konta, brak reklam, brak zakupów.
- Analityka podstawowa i zbieranie crashów.

**Wyjście:** gra w 10 sesji testowych bez błędów krytycznych; ocena zabawy ≥ 4/5 w teście z użytkownikami; wolne od błędów zadania trwałe i timery.

### Faza 2 – Panel admina i treści zdalne (7–9 tyg.)

**Zakres:**

- Backend z API treści (kategorie, zadania, tłumaczenia, wersje).
- Panel: CRUD treści, podgląd karty, walidacja tagów, workflow, języki.
- Synchronizacja treści do aplikacji z cache offline i wersjonowaniem.
- Role (admin, redaktor, tłumacz, agent-redaktor), log audytowy.
- Import/eksport CSV/JSON z walidacją i trybem próbnym (dry-run).
- Serwer MCP z narzędziami do tworzenia szkiców, walidacji, tłumaczeń i publikacji po automatycznych bramkach.
- Jawne tłumaczenia maszynowe z oznaczeniem, kontrolą tagów i automatyczną weryfikacją.
- Zestaw startowy (PL i EN) wprowadzony tym pipeline’em.

**Wyjście:** nowa paczka opublikowana z panelu pojawia się w aplikacji bez aktualizacji sklepu; agent AI (lub tłumacz) może uzupełnić język bez udziału programisty.

### Faza 3 – Konta, premium i monetyzacja (5–7 tyg.)

**Zakres:**

- Opcjonalne logowanie (Apple, Google, e-mail), synchronizacja zakupów i ekip.
- Subskrypcja Premium (plany, okres próbny, zarządzanie i przywracanie), płatne paczki.
- Reklamy: baner, interstitial z limitami, rewarded video, zgody (RODO/ATT).
- Zdalne flagi i konfiguracja częstotliwości reklam z panelu.
- Paywall i oferty sezonowe.

**Wyjście:** poprawny przepływ zakupu na obu platformach, zgodność z politykami sklepów, brak reklam w trakcie karty i timera.

### Faza 4 – Beta zamknięta i premiera w sklepach (4–5 tyg.)

- TestFlight i testy zamknięte w Google Play (kilkadziesiąt do kilkuset osób).
- Materiały sklepowe: ikony, zrzuty ekranu, opisy PL/EN i ASO bez wzmianek o alkoholu; klasyfikacja wiekowa zgodna z faktyczną zawartością.
- Polityka prywatności, regulamin, wsparcie, formularz kontaktowy.
- Monitoring (crash, wydajność, analityka), plan reakcji na odrzucenia.
- **Wyjście:** publikacja w Google Play i App Store, pierwszy raport tygodniowy.

### Faza 5 – Wzrost i rozszerzenia (ciągłe)

- Nowe języki (np. DE, ES, UK) przez panel.
- Zadania sponsorowane i panel partnera (kampanie, raporty).
- Własne zadania użytkownika, płeć gracza i lepsza odmiana.
- Sezonowe paczki i kampanie (Sylwester, wakacje, Halloween).
- Tryby: tournament/punktacja, „karty chaosu”, gra zdalna (każdy na swoim telefonie) – po analizie popytu.
- Eksperymenty A/B (ceny, częstotliwość reklam, paywall).

## 6. Ustalenia i pytania otwarte

Poniższe ustalenia wynikają z rozmowy z właścicielem produktu i obowiązują w kolejnych specyfikacjach.

| Obszar | Ustalenie | Konsekwencja dla specyfikacji |
| --- | --- | --- |
| Alkohol | Gra jest alkoholowa w zamyśle i użytkownicy o tym wiedzą, ale oficjalnie (nazwa, opisy w sklepach, grafiki, marketing, nazwy opcji w interfejsie) alkohol nie jest wymieniany | Neutralna warstwa publiczna; ocena wiekowa i opisy zgodne z faktyczną zawartością (patrz 4.5) |
| Rynki | Cała Europa od startu, językowo PL i EN | Zgody RODO, ceny w kilku walutach, prawo konsumenckie UE, język jako dane (dodawanie bez kodu) |
| Płeć i odmiana | Treści neutralne rodzajowo na MVP | Brak tagów odmiany; wytyczne redakcyjne pisania zadań bez form rodzajowych |
| Monetyzacja | Subskrypcja | Plany, okres próbny i stały dopływ nowych treści (patrz 4.2) |
| Treści | Tworzy i publikuje głównie agent AI; administrator interweniuje w ostateczności | Import/eksport, serwer MCP, jawne i weryfikowane tłumaczenia (patrz 3.1) |

Pytania, które pozostają otwarte:

1. **Plany subskrypcji:** tygodniowy, miesięczny, roczny? Okres próbny? Czy testujemy też zakup jednorazowy obok subskrypcji?
2. **Treści na premierę:** ile zadań na język (np. 300) i kto weryfikuje wersję angielską?
3. **Tłumaczenia maszynowe:** jaki dostawca (model językowy czy dedykowane narzędzie) i jaki glosariusz marki?
4. **MCP:** z jakich agentów będzie korzystał administrator i czy serwer ma być dostępny zdalnie (logowanie OAuth), czy lokalnie?
5. **Gra zdalna** (każdy na swoim telefonie): w zakresie czy poza?
6. **Zadania trwałe:** czy akceptujesz limit 3 aktywnych naraz i wygasanie zadania po usunięciu gracza?
7. **Partnerzy:** czy sponsorzy dostają własny dostęp do panelu?
8. **Zespół i budżet:** kto buduje MVP (wpływa na wybór technologii)?
9. **Marka:** nazwa i ton komunikacji, potrzebne przed projektem UI.

## 7. Prompt do v0 (UI aplikacji mobilnej)

Poniższy prompt jest po angielsku, bo v0 generuje lepsze wyniki w tym języku. Treści przykładowe są po polsku, żeby zobaczyć realne długości tekstów. Uwaga: v0 generuje UI webowe (React/Tailwind), więc to prototyp wizualny, a nie kod końcowy aplikacji mobilnej.

```
Design a mobile-first party game app UI (viewport 390x844, iOS/Android style, no desktop layout). Build a clickable prototype using React and Tailwind with these screens and a bottom-safe-area layout. The app is a "spin the wheel" party game: a wheel picks a player (or "Everyone") and shows a task or question card.

VISUAL STYLE
- Dark theme by default, party/nightlife vibe: deep navy/black background, neon accents (magenta, electric blue, lime), subtle glow, rounded 20-28px corners, chunky friendly typography (rounded sans, bold headings), large touch targets (min 48px), high contrast, playful but not childish.
- Smooth micro-animations: wheel spin with easing and a tick feel, card flip/slide-in, confetti burst when "Everyone" lands.
- Include a light theme variant toggle in Settings.
- All text must be i18n-ready: use a simple t('key') helper and keep Polish (default) and English dictionaries side by side; language switcher in Settings.

SCREENS
1. Splash / Home: app logo placeholder, big primary button "Nowa gra" (New game), secondary "Ostatnia ekipa" (Last group), icon buttons for Settings and Premium (crown).
2. Add players: input with "Dodaj" button, list of player chips with avatar color + name, swipe or tap to remove, minimum 2 players indicator, "Dalej" (Next) button disabled until valid. Show example names: Adrian, Kasia, Marek, Ola.
3. Choose categories: grid of selectable category cards with icon, name, short description, and badges: "Free", "Premium" (lock icon), "Sponsor", "18+". Examples: Podstawowe, Śmieszne, Odważne, Pary, Wspomnienia, Sylwester. Multi-select, "Start" button. Tapping a locked category opens a bottom sheet offering "Odblokuj na tę sesję (obejrzyj reklamę)" or "Kup Premium".
4. Game screen: large colorful wheel with player names as segments plus one special "WSZYSCY" segment; pointer on top; big "Kręć" button; top bar with pause, round counter, and a small chip showing active ongoing tasks (e.g., "Aktywne zadania: 1"). Sound and haptics toggles accessible.
5. Task card (after the wheel stops), variants:
   a) Single player: title "Nocne gastro", body "Adrian, jeśli nigdy nie podzieliłeś się z nikim swoim kebabem, napij się lub wykonaj zadanie i następnym razem pomyśl o przyjacielu w potrzebie." Buttons: "Zrobione", "Pas / Piję", and a small "Dalej".
   b) Ongoing task: title "Machanie", body "Adrian, od teraz przed napiciem się musisz pomachać do któregoś z graczy." with a tag "Zadanie trwałe" and a note "Potrwa kilka rund".
   c) Ongoing task ending: title "Koniec zadania", body "Adrian, nie musisz już machać." with a calm "Ok" button.
   d) Everyone: confetti/glow, title "Wszyscy", body "Każdy po kolei wymienia markę auta. Kto pierwszy się zatnie – pije."
   e) Timer: title "Komplementy", body "Kasia, komplementuj Marka przez 30 sekund." with a large circular countdown timer, start/pause, and a sound cue when it finishes.
   f) Sponsored: clearly labeled "Partner" badge, same card layout, brand logo placeholder.
6. Between-rounds interstitial placeholder (full-screen ad mock with "Zamknij" after 5 s) and a small banner ad placeholder on non-game screens only. Do not show ads on task cards.
7. Pause menu: resume, active tasks list, edit players, change categories, end game.
8. Game summary: simple recap (rounds played, most spun player, funniest task chip) with "Zagraj ponownie" and "Nowa ekipa".
9. Settings: language (Polski, English, + "Dodaj język" placeholder), theme, sound volume, music, haptics, wheel spin duration, content intensity (Łagodne / Standard / Odważne), "Kary alternatywne" toggle (tasks and points instead of drinking), show 18+ content toggle, privacy & consents, restore purchases, account (optional sign-in: Apple, Google, e-mail; a "Kontynuuj jako gość" option), delete data.
10. Premium paywall: crown icon, bullet benefits (brak reklam, wszystkie kategorie, własne zadania, zapisane ekipy), subscription plans (tygodniowy, miesięczny, roczny with a "best value" badge, e.g. "14,99 zł / mies.", "79,99 zł / rok") and a "3 dni za darmo" trial note with clear renewal and cancellation text, "Kup Premium" and "Przywróć zakupy".
11. Age gate / first-launch consent screens: 18+ confirmation, privacy consent, short responsible-play note (take breaks, look after each other).

INTERACTION NOTES
- Entire game flow is playable in the prototype with mock data and simulated random selection; the wheel should spin and land on a random segment.
- Show template tags resolved in text (e.g., {gracz} replaced by a real name).
- Make states clear: empty state, loading state, disabled buttons, and error toast.
- Use accessible contrast, visible focus states, and support larger font sizes.

DELIVERABLE
A single Next.js/React project with separate components per screen, a mock data file for categories and tasks (PL + EN), and a simple state machine for the game flow.
```

### Prompt pomocniczy – panel admina (v0)

```
Design a responsive desktop web admin dashboard (light theme with a dark mode toggle) for managing a party-game app's content. Use React and Tailwind with a sidebar layout.

Sections: Dashboard (KPIs and charts), Content (table of tasks with filters by category, language, type, status, flags 18+/sponsored/ongoing/timer), Task editor (side-by-side language columns PL/EN, type selector: single, everyone, timer, ongoing; ongoing tasks show "ends after N rounds (min/max)" and an end-text template; a template tag toolbar to insert {gracz}, {losowy_gracz}, {timer:30}, {sponsor}; live phone-card preview with sample names; validation warnings for unknown tags), Categories & Packs (assign to Free/Premium/Paid/Sponsored, seasonal date windows), Languages (completeness per language, add new language), Sponsors & Campaigns (campaign list, limits, targeting, impressions report), Monetization (ad frequency settings, feature flags, price offers), Users & Roles (admin, editor, translator, partner), Audit log.

Use clean data-dense tables, status badges (draft, in review, published, retired), bulk actions, and a clear publish workflow with scheduling.
```

## 8. Wejście do Spec Kit – sugerowany podział na specyfikacje

1. Rdzeń gry (gracze, kategorie, koło, karta, szablony, timery, zadania trwałe).
2. Treści i lokalizacja (model danych, tagi, wersje językowe, odmiana).
3. Panel admina i API treści.
4. Ustawienia, dźwięki, haptyka, dostępność.
5. Konta i zakupy (Premium, paczki, przywracanie).
6. Reklamy i zgody (RODO, ATT, polityki sklepów).
7. Treści sponsorowane i kampanie.
8. Publikacja w sklepach (materiały, klasyfikacje, compliance).
