# Spinzy

Offline party game for iOS, Android and web, built with Expo (React Native + TypeScript).
This repository is an npm workspace; the app lives in `apps/mobile`.

## Prerequisites

| Tool                                      | Needed for              | Install                                                                                                     |
| ----------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| Node LTS from `.nvmrc` + npm              | everything              | `nvm use`                                                                                                   |
| Chrome (+ Chrome DevTools MCP for agents) | web verification        | MCP configuration                                                                                           |
| Xcode + iOS Simulator                     | iOS                     | Xcode from the App Store, then **once, by a human (admin):** `sudo xcode-select -s /Applications/Xcode.app` |
| CocoaPods                                 | iOS native build        | `brew install cocoapods`                                                                                    |
| Android SDK + emulator (API 34+), JDK 17  | Android                 | `brew install --cask android-commandlinetools` → `sdkmanager` / `avdmanager`                                |
| Maestro CLI                               | native end-to-end tests | `brew install mobile-dev-inc/tap/maestro`                                                                   |

No environment variables or secrets are required.

## Commands

Run every command from the repository root. They are non-interactive and exit with a non-zero
code on failure; CI (`.github/workflows/ci.yml`) uses the same set.

| Command                              | Purpose                                                                                                                                                                            |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm ci`                             | Install dependencies from the lockfile                                                                                                                                             |
| `npm run format` / `format:check`    | Prettier write / check                                                                                                                                                             |
| `npm run lint`                       | ESLint, including the hardcoded-UI-text gate (`i18next/no-literal-string`) and the network-API ban                                                                                 |
| `npm run lint:duplication`           | `jscpd` duplication gate on `apps/mobile/app`, `apps/mobile/src` and `packages/content-model/src`                                                                                  |
| `npm run typecheck`                  | `tsc --noEmit` in every workspace                                                                                                                                                  |
| `npm test`                           | Tests of every workspace: Jest in `apps/mobile` (unit, screen flows, translation completeness, colour contrast, quality-gate fixtures) and `node:test` in `packages/content-model` |
| `npm run content:validate -- <file>` | Validate a content set; options `--mode` (`authoring`/`release`) and `--format` (`text`/`json`); exit code 0 valid, 1 errors, 2 unreadable or bad arguments                        |
| `npm run verify`                     | `format:check && lint && lint:duplication && typecheck && test` — local equivalent of the `quality` job                                                                            |
| `npm run web`                        | Expo dev server for web at http://localhost:8081                                                                                                                                   |
| `npm run web:export`                 | Static web build into `apps/mobile/dist`                                                                                                                                           |
| `npm run android` / `npm run ios`    | Debug build and launch on an emulator / simulator                                                                                                                                  |
| `npm run build:android:release`      | Release `.apk` (embedded JS bundle) → `apps/mobile/build/spinzy-release.apk`; set `ANDROID_ARCHITECTURES` (e.g. `x86_64`) to build one ABI only                                    |
| `npm run build:ios:simulator`        | Release simulator `.app` → `apps/mobile/build/Spinzy.app`                                                                                                                          |
| `npm run e2e`                        | Maestro flows in `apps/mobile/.maestro` against the installed release build                                                                                                        |

## Verifying on the web

1. `npm run web` and open http://localhost:8081 in Chrome (an agent can drive it with Chrome
   DevTools MCP or Playwright).
2. Home → “New game” shows the coming-soon message; “Settings” opens settings, “Back” returns.
3. Settings → switch language and theme; both apply instantly and survive a reload.

`CI=1 npm run web` disables file watching — restart the server after adding files such as a new
dictionary. The full checklist is in `specs/001-app-foundation/quickstart.md`.

## Adding a language

Copy `apps/mobile/src/i18n/locales/en.json` to `<languageCode>.json`, set `nativeName` and
translate the messages. No code changes are needed; `npm test` fails with
`missing key "<key>" in "<languageCode>"` until the dictionary is complete.
