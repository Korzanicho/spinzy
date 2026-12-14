# Przewodnik autora treści Spinzy (PL)

Przewodnik dla wszystkich, którzy piszą lub recenzują treści Spinzy: paczki, kategorie i
zadania. Kontrakt maszynowy to JSON Schema
[`../schema/content-set.v1.schema.json`](../schema/content-set.v1.schema.json); listy zamknięte i
limity poniżej są generowane z tego samego źródła co schemat, więc nigdy się nie rozjadą.
Wersja angielska: [`authoring-guide.en.md`](authoring-guide.en.md).

## Struktura zestawu treści

Zestaw treści to jeden dokument JSON z polami `schemaVersion`, `languages`, `packs`,
`categories` i `tasks`. Każdy element ma stały `id` (małe litery, kebab-case, nigdy nie używany
ponownie), `status` (`draft` → `in-review` → `published` → `retired`), `revision` (zwiększaj przy
każdej zmianie), `origin` (kto go utworzył) oraz wpis w `localizations` dla każdego języka.

Do graczy trafiają tylko elementy `published`. Wycofane elementy zostają w pliku, aby ich id
nigdy nie zostały użyte ponownie. Nieznane klucze są odrzucane wszędzie poza `extensions`.

## Pisanie neutralne rodzajowo

Spinzy nie zna płci graczy, a w fazie 1 imiona nie są odmieniane. Każdy tekst musi brzmieć
poprawnie dla każdej osoby. Unikaj czasowników w czasie przeszłym, przymiotników i imiesłowów
zgadzających się z rodzajem, a także odmiany imion. Pomagają: tryb rozkazujący, czas
teraźniejszy, rzeczowniki „osoba” i „gracz” w funkcji etykiety, konstrukcje z dwukropkiem.

- ❌ `{gracz}, czy kiedyś zakochałeś się w nauczycielce?` → ✅ `{gracz}, czy zdarzyło ci się zakochać w kimś z nauczycieli?`
- ❌ `{gracz} był najgłośniejszy wczoraj? Pije.` → ✅ `{gracz}: najgłośniejsza osoba wczoraj? Pij.`
- ❌ `{losowy_gracz} jest zmęczony, więc tańczy.` → ✅ `{losowy_gracz}, czas na taniec!`
- ❌ `Najmłodszy gracz pije.` → ✅ `Najmłodsza osoba przy stole pije.`
- ❌ `{gracz}, kto był twoim pierwszym chłopakiem?` → ✅ `{gracz}, opowiedz o swojej pierwszej randce.`
- ❌ `{gracz}, byłeś dziś miły dla {losowy_gracz}?` → ✅ `{gracz}: komplement dla osoby obok. Odbiorca: {losowy_gracz}.`
- ❌ `{wszyscy}: reszta wybiera zwycięzcę.` → ✅ `{wszyscy}: reszta oklaskami wskazuje, kto wygrywa.`
- ❌ `{gracz}, byłaś kiedyś na diecie?` → ✅ `{gracz}, jakie danie mogłoby być twoim ulubionym na zawsze?`

## Używanie tagów

Tagi to miejsca, które aplikacja wypełnia po wylosowaniu zadania. Pisz je dokładnie tak jak w
tabeli, z nawiasami klamrowymi. Walidator pilnuje, by:

- w `title` nie było tagów;
- `{gracz}` występował tylko w zadaniach dla jednej osoby (`audience: single`);
- `{sponsor}` występował tylko w zadaniach sponsorowanych;
- w tekście był najwyżej jeden `{timer:N}`, nigdy w `endText` i nigdy w zadaniach trwałych;
- każda lokalizacja zadania używała tego samego zestawu tagów;
- `{losowy_gracz_2}` występował tylko wtedy, gdy tekst tej samej lokalizacji używa też
  `{losowy_gracz}`;
- minimalna liczba graczy wynikała z użytych tagów: każdy tag osoby (kolumna „Osoba”) wskazuje
  inną osobę, więc zadanie wymaga tylu graczy, ile różnych tagów osób występuje łącznie
  w `body`, `alternativeBody` i `endText` jednej lokalizacji, i nigdy mniej niż 2.

<!-- generated:tags -->
| Tag | Parametr | Osoba | Odbiorcy | Pozycja | Ograniczenia | Znaczenie | Przykład |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `{gracz}` | — | tak | `single` | `base-form` | — | Imię osoby, której jest tura. | `{gracz}, opowiedz dowcip.` |
| `{losowy_gracz}` | — | tak | `single`, `everyone` | `base-form` | — | Imię losowej innej osoby z ekipy. | `{gracz}, wybierz piosenkę. Partner do duetu: {losowy_gracz}.` |
| `{losowy_gracz_2}` | — | tak | `single`, `everyone` | `base-form` | — | Imię drugiej losowej osoby, innej niż {losowy_gracz}. | `Pojedynek: {losowy_gracz} kontra {losowy_gracz_2}.` |
| `{nastepny_gracz}` | — | tak | `single`, `everyone` | `base-form` | — | Imię osoby, która ma następną turę. | `Sędzia tej rundy: {nastepny_gracz}.` |
| `{wszyscy}` | — | — | `single`, `everyone` | `base-form` | — | Cała ekipa (wstawiane jako nazwa grupy, np. „Wszyscy”). | `{wszyscy}: na zdrowie!` |
| `{timer:N}` | liczba całkowita 5–300 s | — | `single`, `everyone` | `standalone` | tylko w `body`, `alternativeBody`; najwyżej 1 w tekście; nie w zadaniach trwałych | Odliczanie podanej liczby sekund; czyni zadanie zadaniem na czas. | `Wymień dziesięć marek aut. {timer:30}` |
| `{liczba_graczy}` | — | — | `single`, `everyone` | `agreement-neutral-number` | — | Liczba osób w grze. | `Liczba graczy: {liczba_graczy}.` |
| `{numer_rundy}` | — | — | `single`, `everyone` | `agreement-neutral-number` | — | Numer bieżącej rundy. | `Runda {numer_rundy}: zamiana miejsc.` |
| `{sponsor}` | — | — | `single`, `everyone` | `base-form` | tylko w zadaniach sponsorowanych | Nazwa sponsora z danych sponsoringu zadania; tylko w zadaniach sponsorowanych. | `Sponsor: {sponsor}.` |
<!-- /generated:tags -->

## Pozycje tagów

W fazie 1 tagi nie są odmieniane, więc każdy tag może stać tylko tam, gdzie jego nieodmieniona
forma jest poprawna gramatycznie. Kolumna „Pozycja” w tabeli mówi, która reguła obowiązuje.

### `base-form`

Imiona zostają w mianowniku. Stawiaj je tam, gdzie nie potrzeba końcówki: na początku zdania
jako zwrot do osoby, po dwukropku lub w wyliczeniu.

- ✅ `{gracz}, opowiedz dowcip.`
- ✅ `Partner: {losowy_gracz}.`
- ❌ `Oddaj kieliszek {losowy_gracz}owi.` (celownik imienia)

### `agreement-neutral-number`

Liczba nie może wymuszać zgody okolicznych słów. Stawiaj ją po etykiecie lub dwukropku.

- ✅ `Liczba graczy: {liczba_graczy}.`
- ✅ `Runda {numer_rundy}: zamieńcie się miejscami.`
- ❌ `{liczba_graczy} graczy pije.` (rzeczownik musi zgadzać się z liczbą)

### `standalone`

Licznik czasu jest pokazywany jako osobny element. Stawiaj go na końcu tekstu, nigdy w zdaniu.

- ✅ `Wymień dziesięć marek aut. {timer:30}`
- ❌ `Masz {timer:30} sekund na dziesięć marek aut.`

## Limity

Długości liczone są w znakach Unicode, z tagami zapisanymi dosłownie.

<!-- generated:limits -->
| Limit | Wartość |
| --- | --- |
| `elementId` | długość ≥ 3, długość ≤ 64 |
| `languageNativeName` | długość ≤ 32 |
| `originSource` | długość ≤ 200 |
| `machineTranslationProvider` | długość ≤ 100 |
| `packName` | długość ≤ 32 |
| `packDescription` | długość ≤ 160 |
| `categoryName` | długość ≤ 24 |
| `categoryDescription` | długość ≤ 60 |
| `sponsorName` | długość ≤ 40 |
| `taskTitle` | długość ≤ 40 |
| `taskBody` | długość ≤ 280 |
| `taskAlternativeBody` | długość ≤ 280 |
| `taskEndText` | długość ≤ 160 |
| `ongoingSpins` | wartość ≥ 1, wartość ≤ 50 |
| `ongoingMinutes` | wartość ≥ 1, wartość ≤ 120 |
| `timerSeconds` | wartość ≥ 5, wartość ≤ 300 |
| `taskMinimumPlayers` | wartość ≥ 2 |
<!-- /generated:limits -->

## Listy zamknięte

Akceptowane są tylko poniższe wartości.

<!-- generated:closed-lists -->
| Lista | Dozwolone wartości |
| --- | --- |
| `accessPlans` | `free`, `premium`, `paid`, `sponsored` |
| `categoryAccents` | `pink`, `blue`, `lime` |
| `categoryIcons` | `sparkles`, `smile`, `flame`, `heart`, `camera`, `party` |
| `ongoingEndConditionKinds` | `spin-count`, `duration` |
| `originKinds` | `human`, `ai`, `import` |
| `provenanceKinds` | `original`, `human-translation`, `machine-translation` |
| `tagPlacements` | `base-form`, `agreement-neutral-number`, `standalone` |
| `taskAudiences` | `single`, `everyone` |
| `taskIntensities` | `mild`, `standard`, `daring` |
| `taskLocalizationTemplateFields` | `body`, `alternativeBody`, `endText` |
| `verificationStatuses` | `unverified`, `auto-verified`, `human-verified` |
| `workflowStatuses` | `draft`, `in-review`, `published`, `retired` |
<!-- /generated:closed-lists -->

## Intensywność i 18+

`intensity` opisuje śmiałość zadania: `mild`, `standard` lub `daring`. Oznacz zadanie
`isAdultOnly`, gdy nadaje się tylko dla dorosłych; zadanie w kategorii 18+ zawsze jest 18+.
Wzmianki o piciu oznaczaj osobno przez `referencesDrinking`; ta flaga sama nie czyni zadania 18+.

## Zasady bezpieczeństwa

Nigdy nie pisz zadań, które:

- wymagają czegoś niebezpiecznego, nielegalnego lub ryzykownego fizycznie;
- upokarzają, zawstydzają lub dotyczą wyglądu, ciała czy tożsamości gracza;
- wywierają presję, by pić, pić więcej lub szybciej;
- wymagają dotykania innej osoby bez jasnej możliwości odmowy.

Każde zadanie musi dać się odrzucić bez kosztów towarzyskich.

## Warstwa publiczna

Nazwy, opisy i ikony paczek oraz kategorii są widoczne w sklepach z aplikacjami i na ekranie
głównym. Nie mogą wspominać o alkoholu. Każdy język z `languages` potrzebuje listy słów do tej
kontroli; jej brak daje ostrzeżenie `public-layer.word-list-missing`.

## Kary alternatywne

Gdy zadanie wspomina o piciu (`referencesDrinking: true`), możesz dodać `alternativeBody`
(zalecane), które zastępuje picie punktami lub innym zadaniem. Musi używać dokładnie tych samych tagów co `body`.

- `body`: `{gracz}, pij albo zdradź sekret.`
- `alternativeBody`: `{gracz}, oddaj punkt albo zdradź sekret.`

## Zadania sponsorowane i trwałe

- Zadanie **sponsorowane** ma `sponsorship.sponsorName` i może używać `{sponsor}`.
- Zadanie **trwałe** (`ongoing`) działa przez określoną liczbę obrotów lub minut i wymaga
  `endText`, pokazywanego po jego zakończeniu. Zadania trwałe nie mogą mieć licznika czasu.

## Pochodzenie i weryfikacja

Każda lokalizacja zapisuje `provenance`: `original`, `human-translation` lub
`machine-translation` (z `sourceLanguage` i `provider`). Tłumaczenia maszynowe zaczynają jako
`unverified`; recenzent ustawia `human-verified` po ich sprawdzeniu.

## Kontrakty dla narzędzi zapisujących

Narzędzia zapisujące zestawy treści (edytory, importery, generatory AI) muszą:

- zachowywać stałe id i nigdy nie używać ponownie id wycofanych elementów;
- zwiększać `revision` przy każdej zmianie;
- zgodnie z prawdą zapisywać `origin` i `provenance`;
- uruchamiać walidator przed zapisem i odmawiać publikacji zestawu z błędami.

## Walidacja

```sh
npm run content:validate -- path/to/content-set.json
```

Kod wyjścia `0` oznacza poprawny zestaw, `1` błędy, `2` nieczytelny plik. Ostrzeżenia nie
blokują publikacji, ale warto je przejrzeć. Dodaj `--format json`, by dostać wynik maszynowy.

Zmiany schematu podlegają zasadom z [`schema-versioning.md`](schema-versioning.md).
