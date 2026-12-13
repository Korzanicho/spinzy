# Quickstart / Validation Guide: Fundament aplikacji (001)

Przewodnik walidacji end-to-end dla agenta AI i człowieka. Polecenia:
[contracts/developer-commands.md](./contracts/developer-commands.md); elementy UI:
[contracts/ui-screens.md](./contracts/ui-screens.md).

## Wymagania wstępne

| Narzędzie | Do czego | Instalacja |
|-----------|----------|------------|
| Node LTS (`.nvmrc`) + npm | wszystko | `nvm use` |
| Chrome + Chrome DevTools MCP | weryfikacja web (agent) | konfiguracja MCP |
| Xcode + iOS Simulator | iOS | `sudo xcode-select -s /Applications/Xcode.app` (jednorazowo, człowiek — admin) |
| Android SDK + emulator (API 34+) | Android | `brew install --cask android-commandlinetools` → `sdkmanager` / `avdmanager` |
| Maestro CLI | E2E natywne | `brew install maestro` |

## 1. Bramki jakości (US4)

```bash
npm ci
npm run verify
```

**Oczekiwane**: kod wyjścia 0; podsumowanie Jest bez porażek.

Kontrola negatywna (SC-006) — każdy krok osobno, potem `git checkout -- .`:

| Zmiana | Polecenie | Oczekiwany błąd |
|--------|-----------|-----------------|
| Dodaj `<Text>Hello</Text>` w `apps/mobile/app/index.tsx` | `npm run lint` | `i18next/no-literal-string` z plikiem i linią |
| Usuń dowolny klucz z `apps/mobile/src/i18n/locales/pl.json` | `npm test` | `missing key "<key>" in "pl"` |
| Zmień oczekiwanie w dowolnym teście | `npm test` | nazwa niezdanego testu |
| Skopiuj `apps/mobile/src/ui/PrimaryButton.tsx` jako `PrimaryButtonCopy.tsx` | `npm run lint:duplication` | `jscpd` wskazuje zduplikowany fragment i oba pliki |

## 2. Trzeci język bez zmian w logice (SC-005, US2 AS5)

```bash
cp apps/mobile/src/i18n/locales/en.json apps/mobile/src/i18n/locales/de.json
# zmień "nativeName" na "Deutsch"
npm test && npm run web
```

**Oczekiwane**: testy zielone; w Ustawieniach pojawia się „Deutsch”. `git diff --stat`
pokazuje wyłącznie plik słownika. Usuń plik po weryfikacji. Uruchomiony wcześniej serwer
(zwłaszcza z `CI=1`, który wyłącza obserwację plików) zrestartuj, aby Metro wykrył nowy plik.

## 3. Weryfikacja na web przez Chrome DevTools MCP (US1–US3, US5, SC-008)

```bash
npm run web   # http://localhost:8081
```

1. Otwórz stronę z językiem przeglądarki `pl` → Home po polsku, motyw ciemny (US2 AS1, US3 AS1).
2. Kliknij „Nowa gra” → komunikat „wkrótce”, brak błędu w konsoli (US1 AS4).
3. Kliknij wejście do ustawień → ekran Ustawienia; wstecz → Home (US1 AS2).
4. Ustawienia → „English” → wszystkie teksty po angielsku natychmiast (US2 AS3, SC-002).
5. Ustawienia → motyw jasny → zmiana natychmiast (US3 AS2).
6. Przeładuj stronę → nadal angielski i jasny, pierwsza klatka jasna (US2 AS4, US3 AS3).
7. Zrzut drzewa a11y (snapshot): każdy przycisk ma nazwę w bieżącym języku, opcje mają stan
   `selected`/`checked` (US5 AS2).
8. Emulacja `prefers-reduced-motion: reduce` → przejścia bez animacji (US5 AS3).
9. Panel Network: 0 żądań poza zasobami lokalnego serwera deweloperskiego (SC-010).
10. Ustaw w `localStorage` klucz `spinzy.preferences` (na web MMKV dodaje prefiks:
    `mmkv.default\spinzy.preferences`) na `"zepsute"` → przeładuj → start
    z domyślnymi (edge case, FR-017).

## 4. Natywnie — Android i iOS (US1, SC-001, SC-004, SC-010)

```bash
npm run build:android:release   # instalacja .apk na emulatorze
npm run e2e
npm run build:ios:simulator     # instalacja .app na symulatorze
npm run e2e
```

**Oczekiwane**: wszystkie flow Maestro zielone (`launch-offline`, `switch-language`,
`switch-theme`). Ręczne dopełnienie (Maestro MCP/CLI lub człowiek):
- największy rozmiar czcionki systemowej → tekst nieobcięty, przewijanie działa (US5 AS1);
- Android: „wstecz” na Home minimalizuje aplikację (US1 AS3);
- 10 restartów (w tym restart emulatora) → zachowany język i motyw (SC-004);
- zimny start < 3 s do ekranu Home (SC-001; pomiar `adb shell am start -W` / Maestro).

## 5. CI (US4 AS4, SC-007)

Otwórz PR → workflow `CI` ma joby `quality`, `android`, `ios` zielone, każdy < 20 min;
artefakty `.apk` i `.app` dostępne do pobrania.
