# Implementation Plan: Fundament aplikacji mobilnej

**Branch**: `001-app-foundation` | **Date**: 2026-12-12 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-app-foundation/spec.md`

## Summary

Uruchamialny szkielet aplikacji Spinzy na iOS i Android z jednego kodu: ekran Home
(„Nowa gra” = „wkrótce”, wejście do ustawień) i Settings (język PL/EN, motyw ciemny/jasny),
słowniki tłumaczeń jako dane odkrywane automatycznie, tokeny wizualne z prototypu
skorygowane do WCAG AA, preferencje zapisywane lokalnie i odczytywane synchronicznie przed
pierwszym renderem, pełne bramki CI (format, lint z wykrywaniem zahardkodowanych tekstów,
typecheck, Jest, kompletność tłumaczeń, buildy + Maestro na obu platformach).
Podejście techniczne: **Expo SDK 58 (React Native, TypeScript), Expo Router, i18next,
MMKV, Jest + Maestro, GitHub Actions**, monorepo npm workspaces (`apps/mobile`) gotowe na
współdzielony pakiet logiki (003). Szczegóły i alternatywy: [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 6.0 (`strict`; <6.1 wymagane przez `typescript-eslint`), Node LTS (24 w `.nvmrc`, `engines >=22.13`)

**Primary Dependencies**: Expo SDK 58 (React Native 0.88, React 19.3, New Architecture),
`expo-router`, `expo-localization`, `expo-font` + `@expo-google-fonts/nunito`,
`expo-splash-screen`, `expo-system-ui`, `react-native-safe-area-context`,
`react-native-mmkv`, `i18next` + `react-i18next`, `@expo/vector-icons` (ikona zaznaczenia
opcji — wybór nie tylko kolorem, FR-022; dołączona do Expo, brak alternatywy w platformie);
dev: ESLint (+ `eslint-plugin-i18next`), Prettier, `jscpd`, `ajv` (walidacja słowników względem
JSON Schema w teście kompletności — jedna definicja schematu zamiast ręcznych sprawdzeń) —
uzasadnienie pozostałych w research R1–R10

**Storage**: MMKV (lokalnie na urządzeniu; web → `localStorage`), klucz `spinzy.preferences`

**Testing**: Jest (`jest-expo`) + `@testing-library/react-native` + `expo-router/testing-library`
(unit, kontrakty, integracja przepływu); Maestro (E2E natywne); ESLint fixture gates

**Target Platform**: iOS 16.4+, Android 7.0+ (API 24); web (tylko weryfikacja agentowa)

**Project Type**: mobile-app (cross-platform, bez backendu na tym etapie)

**Performance Goals**: zimny start do Home < 3 s na urządzeniu średniej klasy (SC-001);
zmiana języka/motywu < 0,5 s (SC-003); pełne CI < 20 min (joby równoległe, każdy
`timeout-minutes: 20`; SC-007)

**Constraints**: offline, 0 żądań sieciowych (FR-029), brak konta, orientacja pionowa,
WCAG AA w obu motywach, cele dotyku ≥ 48, brak sekretów w repo

**Scale/Scope**: 2 ekrany, 2 języki, 2 motywy, ~10 kluczy tłumaczeń; fundament pod etapy 004–010

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Zasada | Jak plan ją spełnia | Status |
|--------|---------------------|--------|
| I. Czytelność | Struktura feature-first (`src/i18n`, `src/preferences`, `src/theme`, `src/ui`, trasy w `app/`); nazwy domenowe (`AppPreferences`, `LocaleDictionary`, `resolveDeviceLanguage`, `minimumTouchTarget`); stałe nazwane (`FALLBACK_LANGUAGE_CODE`, `DEFAULT_PREFERENCES`); Prettier + ESLint bez lokalnych wyłączeń. | ✅ |
| II. Prostota / DRY / YAGNI | Brak biblioteki stylów i state managera (context + hook); tokeny i słowniki — jedno źródło; `packages/` dopiero w 003; każda zależność uzasadniona w research (R1–R12) z odrzuconymi prostszymi alternatywami. | ✅ |
| III. Test-First | TDD dla: wyboru języka, walidacji preferencji, rejestru słowników, kontrastu tokenów; test integracyjny przepływu (renderRouter) + Maestro dla kryteriów akceptacji; fixture'y bramek dowodzą, że bramki łapią błędy. | ✅ |
| IV. Offline-first / bez konta | Brak kodu sieciowego, lint blokuje API sieci, font i bundle osadzone, E2E w trybie samolotowym. | ✅ |
| V. Język jako dane | Słowniki JSON odkrywane automatycznie; lista języków z danych; fallback `en`; bramka hardcoded text i kompletności kluczy; test „trzeci język = tylko plik”. | ✅ |
| VI. Neutralna warstwa publiczna | Nazwa „Spinzy”, brak treści/odniesień do alkoholu w UI i metadanych; brak reklam na tym etapie. | ✅ |
| VII. Prywatność i dostępność | Dane tylko lokalne + `clearAllUserData`; brak telemetrii; cele 48, AA (tokeny jasne skorygowane — research R7), skalowanie czcionek, reduce motion, role/stany a11y, wybór nie tylko kolorem. | ✅ |
| VIII. Autonomia agenta | Nieinteraktywne skrypty npm, CI bez kont/sekretów, web + Chrome DevTools MCP i Maestro do samodzielnej weryfikacji; jedyny krok człowieka: `xcode-select` (uprawnienia admin) — zgodny z wyjątkiem zasady. | ✅ |
| Ograniczenia: prototyp tylko jako referencja | Tokeny przeniesione jako wartości; kod `design/` nie jest kopiowany. | ✅ |
| Bramki jakości | Job `quality`: format, lint (w tym hardcoded text), `jscpd` (duplikacja), typecheck, testy, kompletność tłumaczeń; „brak komentarzy *co*” — agent code review przeciw konstytucji (T070); weryfikacja kryteriów na działającej aplikacji w quickstart. | ✅ |

**Wynik bramki (przed Phase 0)**: PASS — brak naruszeń.

**Re-check po Phase 1**: PASS — data model, kontrakty i quickstart nie wprowadziły nowych
warstw ani zależności poza uzasadnionymi w research; jedyne odstępstwo od „najprostszego”
(workspace z jedną aplikacją) wpisane w Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/001-app-foundation/
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/           # Phase 1
│   ├── developer-commands.md
│   │   (schemat słownika przeniesiony do apps/mobile/src/i18n/localeDictionary.schema.json)
│   ├── preferences-storage.md
│   └── ui-screens.md
├── checklists/
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
package.json                 # npm workspaces + skrypty z contracts/developer-commands.md
README.md                    # polecenia, wymagania, ścieżka weryfikacji agentowej
.jscpd.json                  # bramka duplikacji (zasada II)
scripts/                     # build-android-release.sh, build-ios-simulator.sh
package-lock.json
.nvmrc
tsconfig.base.json
eslint.config.mjs            # w tym i18next/no-literal-string, zakaz API sieci
.prettierrc
.github/workflows/ci.yml     # joby: quality, android, ios

apps/mobile/
├── app.config.ts            # nazwa, identyfikatory, orientacja, pluginy (font, splash)
├── package.json
├── tsconfig.json
├── babel.config.js
├── jest.config.js
├── jest.setup.ts            # mocki MMKV, expo-localization
├── app/                     # Expo Router — trasy
│   ├── _layout.tsx          # providery + stos (reduce motion)
│   ├── index.tsx            # Home
│   └── settings.tsx         # Settings
├── src/
│   ├── i18n/
│   │   ├── locales/         # en.json (fallback, źródło typu kluczy), pl.json
│   │   ├── localeDictionary.schema.json  # jedyne źródło schematu słownika
│   │   ├── i18next.d.ts               # typy kluczy z en.json
│   │   ├── supportedLanguages.ts      # rejestr z require.context
│   │   ├── resolveDeviceLanguage.ts
│   │   └── i18nSetup.ts
│   ├── preferences/
│   │   ├── appPreferences.ts          # typ, DEFAULT_PREFERENCES, walidacja
│   │   ├── preferencesStorage.ts      # MMKV: read/write/clearAllUserData
│   │   └── PreferencesProvider.tsx    # usePreferences()
│   ├── theme/
│   │   ├── tokens.ts
│   │   ├── colorContrast.ts           # WCAG ratio (używane w teście tokenów)
│   │   └── ThemeProvider.tsx          # useTheme()
│   ├── accessibility/
│   │   └── useReducedMotion.ts
│   └── ui/                  # PrimaryButton, SegmentedChoice, ScreenContainer
├── __tests__/               # lustrzane do src/ i app/ + flows/ (renderRouter) + support/
│   └── quality-gates/       # fixture'y: hardcoded text → lint musi upaść
├── .maestro/                # launch-offline, switch-language, switch-theme
├── assets/                  # ikona, splash (placeholder z design/public)
└── build/                   # artefakty .apk/.app (gitignored)
```

`ios/`, `android/` i `build/` są generowane i w `.gitignore`.

**Structure Decision**: Monorepo npm workspaces z jedną aplikacją `apps/mobile`
(feature-first w `src/`, trasy w `app/`). `packages/` (np. silnik szablonów 003) i
`apps/admin` (014) dołączą bez przenoszenia istniejącego kodu (FR-027).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| npm workspaces z jedną aplikacją (`apps/mobile`) zamiast aplikacji w root | FR-027 i roadmapa: pakiet logiki (003) i panel (014) współdzielą kod; przeniesienie aplikacji później zmienia ścieżki CI, Maestro, prebuild | Aplikacja w root — tańsza dziś, ale wymusza restrukturyzację repo w 003/014 |
| Dwa poziomy testów przepływu (Jest renderRouter + Maestro) | Konstytucja III wymaga E2E dla kryteriów akceptacji na platformach; Jest daje szybką informację w każdym PR | Tylko Maestro — wolny feedback i brak testu przepływu w jobie `quality`; tylko Jest — nie dowodzi działania natywnego |
