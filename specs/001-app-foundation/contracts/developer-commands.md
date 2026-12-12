# Contract: Developer commands (FR-025)

Wszystkie polecenia uruchamiane z **root repozytorium**, nieinteraktywne, z kodem wyjścia
≠ 0 przy błędzie i czytelnym komunikatem. Ten sam zestaw używa CI (`.github/workflows/ci.yml`).

| Polecenie | Cel | Uwagi |
|-----------|-----|-------|
| `npm ci` | Instalacja zależności z lockfile | Deterministyczne. |
| `npm run format` / `npm run format:check` | Prettier zapis / sprawdzenie | — |
| `npm run lint` | ESLint (w tym `i18next/no-literal-string`, zakaz API sieciowych) | Bramka hardcoded text. |
| `npm run lint:duplication` | `jscpd` na `apps/mobile/app` i `apps/mobile/src` | Bramka duplikacji (zasada II). |
| `npm run typecheck` | `tsc --noEmit` dla wszystkich workspace'ów | — |
| `npm test` | Jest: unit + integracja przepływu + kompletność tłumaczeń + kontrast tokenów + fixture bramek | `CI=true` → bez watch. |
| `npm run verify` | `format:check && lint && lint:duplication && typecheck && test` | Lokalny odpowiednik joba `quality`. |
| `npm run web` | Expo dev server na web (`http://localhost:8081`) | Weryfikacja przez Chrome DevTools MCP. |
| `npm run web:export` | Statyczny build web do `apps/mobile/dist` | Smoke w CI. |
| `npm run android` | `expo run:android` (prebuild + build + instalacja na emulatorze) | Wymaga Android SDK + emulatora. |
| `npm run ios` | `expo run:ios` (prebuild + build + symulator) | Wymaga Xcode (`xcode-select`). |
| `npm run build:android:release` | `prebuild` + `gradlew assembleRelease` → `.apk` | Bundle osadzony, bez Metro. |
| `npm run build:ios:simulator` | `prebuild` + `xcodebuild` Release (simulator) → `.app` | — |
| `npm run e2e` | `maestro test apps/mobile/.maestro` na uruchomionym emulatorze/symulatorze | Wymaga zainstalowanego buildu release. |

Zmienne środowiskowe: brak wymaganych na tym etapie (FR-028).
