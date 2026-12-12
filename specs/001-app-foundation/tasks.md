# Tasks: Fundament aplikacji mobilnej

**Input**: Design documents from `specs/001-app-foundation/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: REQUIRED — constitution principle III (Test-First, NON-NEGOTIABLE) and FR-024.
Within each phase, test tasks come first and MUST fail (red) before the implementation
tasks that make them pass.

**Organization**: Tasks are grouped by user story so each story is an independently testable
increment.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: User story the task belongs to (US1–US5)
- All paths are relative to the repository root.

## Path Conventions

- Monorepo (npm workspaces), app in `apps/mobile/` (plan.md → Project Structure)
- Routes: `apps/mobile/app/`; feature code: `apps/mobile/src/<feature>/`
- Tests: `apps/mobile/__tests__/` mirroring `src/` and `app/`, flows in `__tests__/flows/`
- Maestro E2E: `apps/mobile/.maestro/`
- `apps/mobile/ios/` and `apps/mobile/android/` are generated (`expo prebuild`), never committed

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Runnable, lint/type/test-ready empty Expo workspace.

- [ ] T001 Create root `package.json` (private, `workspaces: ["apps/*", "packages/*"]`, `engines.node >=22.13`) with every script from specs/001-app-foundation/contracts/developer-commands.md (`format`, `format:check`, `lint`, `lint:duplication`, `typecheck`, `test`, `verify`, `web`, `web:export`, `android`, `ios`, `build:android:release`, `build:ios:simulator`, `e2e`) delegating to the `apps/mobile` workspace, and add `.nvmrc` containing `24`
- [ ] T002 Scaffold the Expo SDK 58 app in `apps/mobile/package.json` (`main: "expo-router/entry"`) with dependencies `expo`, `expo-router`, `expo-localization`, `expo-font`, `@expo-google-fonts/nunito`, `@expo/vector-icons`, `expo-splash-screen`, `expo-system-ui`, `expo-status-bar`, `react-native-safe-area-context`, `react-native-screens`, `react-native-mmkv`, `i18next`, `react-i18next`, `react-native-web`, `react-dom` and devDependencies `jest-expo`, `@testing-library/react-native`, `typescript`, `@types/react`, `babel-plugin-require-context-hook`, `ajv`; add root devDependencies `eslint`, `typescript-eslint`, `eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-config-prettier`, `eslint-plugin-i18next`, `prettier`, `jscpd` (research R5, R10); run `npx expo install --fix` and commit the resulting root `package-lock.json`
- [ ] T003 [P] Create `tsconfig.base.json` (`strict: true`, `noUncheckedIndexedAccess`, `resolveJsonModule`) and `apps/mobile/tsconfig.json` extending it with `expo/tsconfig.base` and typed routes (`experiments.typedRoutes` set in T006)
- [ ] T004 [P] Create `.prettierrc` and `.prettierignore` (ignore `apps/mobile/ios`, `apps/mobile/android`, `apps/mobile/dist`, `design/`, `package-lock.json`)
- [ ] T005 [P] Create `eslint.config.mjs` (flat config: `typescript-eslint`, `eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-config-prettier`, `eslint-plugin-i18next`) with: `i18next/no-literal-string` as error on `apps/mobile/app/**` and `apps/mobile/src/**/*.tsx`, configured to report literal strings in JSX text, in attributes `accessibilityLabel`, `accessibilityHint`, `title`, `placeholder`, in screen `options` properties `title`/`headerBackTitle`, and in arguments of `AccessibilityInfo.announceForAccessibility`/`Alert.alert` — choose mode/options so that exactly these are reported (e.g. mode `all` with `callees`/`object-properties` include lists) and non-UI strings never are: `jsx-attributes.exclude` for `testID`, `accessibilityRole`, `accessibilityLanguage`, `name` (icons), `href`, `style`, `nativeID`, plus import/route path strings; no `eslint-disable` may be needed for them; add `.jscpd.json` (threshold 0 on `apps/mobile/app/**`, `apps/mobile/src/**`, min 50 tokens) for `lint:duplication` (constitution II gate); `no-restricted-globals` + `no-restricted-imports` blocking `fetch`, `XMLHttpRequest`, `WebSocket` in `apps/mobile/app/**` and `apps/mobile/src/**` (research R5, R12); ignore `apps/mobile/__tests__/quality-gates/fixtures/**` and generated native dirs
- [ ] T006 [P] Create `apps/mobile/app.config.ts` with named constants `APP_DISPLAY_NAME = 'Spinzy'` and `APP_IDENTIFIER = 'com.spinzy.app'` (iOS `bundleIdentifier`, Android `package`), `orientation: 'portrait'`, `scheme: 'spinzy'`, `experiments.typedRoutes: true`, `web.output: 'single'`, plugins `expo-router`, `expo-font` (embed Nunito 400/700/900 from `@expo-google-fonts/nunito`), `expo-splash-screen` (`backgroundColor: '#171423'`), and placeholder icon/splash copied from `design/public/` into `apps/mobile/assets/` (research R6, R13)
- [ ] T007 [P] Update `.gitignore` with `node_modules/`, `apps/mobile/ios/`, `apps/mobile/android/`, `apps/mobile/dist/`, `apps/mobile/build/`, `.expo/`, `*.apk`, `*.app`
- [ ] T008 [P] Create `apps/mobile/babel.config.js` (`babel-preset-expo`; `babel-plugin-require-context-hook` only when `NODE_ENV === 'test'`), `apps/mobile/jest.config.js` (preset `jest-expo`, `setupFilesAfterEnv` → `jest.setup.ts`, testPathIgnorePatterns for `quality-gates/fixtures`) and `apps/mobile/jest.setup.ts` (in-memory `react-native-mmkv` mock, `expo-localization.getLocales` mock defaulting to `[{ languageCode: 'en' }]`, `require-context-hook` register)
- [ ] T009 Run `npm ci && npm run format:check && npm run lint && npm run lint:duplication && npm run typecheck && npm test -- --passWithNoTests` from the repo root and fix setup until every command exits 0

**Checkpoint**: Empty workspace passes all gates.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Preferences, i18n registry, theme tokens, base UI components and root layout used by every story.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Tests (write first, must fail)

- [ ] T010 [P] Write WCAG contrast-ratio tests (`#000000`/`#ffffff` = 21, equal colors = 1, symmetric argument order, 3- and 6-digit hex) in `apps/mobile/__tests__/theme/colorContrast.test.ts`
- [ ] T011 [P] Write token tests in `apps/mobile/__tests__/theme/tokens.test.ts`: for both themes every text/background pair (`textPrimary`, `textMuted`, `accentPink`, `accentBlue` on `background`/`surface`/`surfaceRaised`; `onAccent` on `accentPink`/`accentBlue` fills, `onAccentLime` on `accentLime` fill) is ≥ 4.5:1 and `controlBorder`/`focusRing` vs `background`/`surface`/`surfaceRaised` is ≥ 3:1, per data-model.md `ThemeTokens.colors` (SC-009, FR-021)
- [ ] T012 [P] Write validation tests in `apps/mobile/__tests__/preferences/appPreferences.test.ts` for `parseStoredPreferences(raw, supportedLanguageCodes)` (codes passed in, e.g. `['en','pl']`), one case per rule of data-model.md `AppPreferences.schemaVersion`, `AppPreferences.languageCode`, `AppPreferences.themeName`, including "one corrupted field does not reset the other"
- [ ] T013 [P] Write contract tests in `apps/mobile/__tests__/preferences/preferencesStorage.test.ts` for `readPreferences(supportedLanguageCodes)` (called with `['en','pl']`) covering every case listed under "Testy kontraktowe" in specs/001-app-foundation/contracts/preferences-storage.md (missing value, `"not json"`, `[]`, `{"schemaVersion":2}`, unknown `languageCode`, write+read round-trip, `clearAllUserData` removes all `spinzy.*` keys, storage throwing on write does not throw outward)
- [ ] T014 [P] Write registry tests in `apps/mobile/__tests__/i18n/supportedLanguages.test.ts` for a pure `buildLanguageRegistry(dictionaryModules)`: language code derived from file name (data-model.md `LocaleDictionary.languageCode`), an invalid code (e.g. `english.json`) or duplicate code throws a descriptive error, entries carry `nativeName` (data-model.md `LocaleDictionary.nativeName`), list sorted by `nativeName`, real registry contains `en` and `pl`

### Implementation

- [ ] T015 [P] Implement `contrastRatio(foreground, background)` (WCAG 2.x relative luminance) in `apps/mobile/src/theme/colorContrast.ts`
- [ ] T016 [P] Implement `apps/mobile/src/theme/tokens.ts`: `ThemeName = 'dark' | 'light'`, `colors: Record<ThemeName, ThemeColors>` per data-model.md `ThemeTokens.colors` (dark from prototype; light accents darkened, `onAccent` per theme and lime used only as fill with `onAccentLime` text — values per research R7), `typography` per data-model.md `ThemeTokens.typography` (Nunito regular/bold/black; `display`, `title`, `body`, `label`), `radii` per data-model.md `ThemeTokens.radii`, `spacing` per data-model.md `ThemeTokens.spacing`, and `minimumTouchTarget` per data-model.md `ThemeTokens.minimumTouchTarget`
- [ ] T017 Implement `apps/mobile/src/preferences/appPreferences.ts`: `AppPreferences` type, `DEFAULT_PREFERENCES`, per-field type predicates and `parseStoredPreferences(raw: string | undefined, supportedLanguageCodes: readonly string[]): AppPreferences` per data-model.md `AppPreferences.schemaVersion`, `AppPreferences.languageCode` (validated against the passed codes, so this module does not depend on the registry from T020), `AppPreferences.themeName`
- [ ] T018 Implement `apps/mobile/src/preferences/preferencesStorage.ts` (`readPreferences(supportedLanguageCodes)`, `writePreferences`, `clearAllUserData`) on the default MMKV instance (web → `localStorage`) under key `PREFERENCES_STORAGE_KEY = 'spinzy.preferences'` per specs/001-app-foundation/contracts/preferences-storage.md; write errors caught and logged only in `__DEV__`
- [ ] T019 [P] Move the schema with `git mv specs/001-app-foundation/contracts/locale-dictionary.schema.json apps/mobile/src/i18n/localeDictionary.schema.json` (single source of truth — constitution II) and update its links in specs/001-app-foundation/data-model.md, research.md, plan.md; create `apps/mobile/src/i18n/locales/en.json` and `apps/mobile/src/i18n/locales/pl.json` conforming to it, with data-model.md `LocaleDictionary.nativeName` (`"English"`, `"Polski"`) and data-model.md `LocaleDictionary.messages` containing all keys listed in data-model.md §2 "Klucze wymagane w etapie 001"
- [ ] T020 Implement `apps/mobile/src/i18n/supportedLanguages.ts`: `FALLBACK_LANGUAGE_CODE = 'en'`, pure `buildLanguageRegistry(dictionaryModules)` deriving each code from the file name and rejecting invalid or duplicate codes per data-model.md `LocaleDictionary.languageCode` (pattern `^[a-z]{2,3}(-[A-Z]{2})?$`), `supportedLanguageCodes`, and `supportedLanguages` built from `require.context('./locales', false, /\.json$/)` (no hard-coded language list; FR-008)
- [ ] T021 Implement `apps/mobile/src/i18n/i18nSetup.ts` (`createI18n(initialLanguageCode)`: i18next + `initReactI18next`, resources from `supportedLanguages`, `fallbackLng: FALLBACK_LANGUAGE_CODE`, `saveMissing: false`, dev-only missing-key warning, `returnNull: false`) and `apps/mobile/src/i18n/i18next.d.ts` augmenting `CustomTypeOptions` with `en.json` messages so unknown keys fail `typecheck`
- [ ] T022 Implement `apps/mobile/src/preferences/PreferencesProvider.tsx`: prop `initialPreferences` (read once by `_layout`, T027) as initial state; i18n instance taken from `useTranslation().i18n` (provider is rendered inside `I18nextProvider`); `usePreferences()` → `{ preferences, activeLanguageCode, setLanguage(code), setTheme(name) }`; setters update state immediately, call `i18n.changeLanguage` for language, then `writePreferences` (contracts/preferences-storage.md "Hook UI"); `activeLanguageCode = preferences.languageCode ?? FALLBACK_LANGUAGE_CODE` (device detection added in US2)
- [ ] T023 Implement `apps/mobile/src/theme/ThemeProvider.tsx` with `useTheme()` returning `{ themeName, colors, typography, radii, spacing, minimumTouchTarget }` derived from `usePreferences().preferences.themeName`
- [ ] T024 [P] Implement `apps/mobile/src/ui/ScreenContainer.tsx` (`SafeAreaView` + `ScrollView`, background from `useTheme()`, content grows/wraps, no fixed heights)
- [ ] T025 [P] Implement `apps/mobile/src/ui/PrimaryButton.tsx` (`Pressable`, `accessibilityRole="button"`, `minHeight`/`minWidth` = `minimumTouchTarget`, accent fill with `onAccent` text, label passed in already translated, `testID` prop)
- [ ] T026 [P] Implement `apps/mobile/src/ui/SegmentedChoice.tsx` (group `accessibilityRole="radiogroup"` with label; options `accessibilityRole="radio"`, `accessibilityState.selected`, optional `accessibilityLanguage`, `testID` per option, ≥ `minimumTouchTarget`, selected option shown by color **and** a non-text check-mark icon from `@expo/vector-icons` in a token color covered by T011 — FR-022)
- [ ] T027 Implement `apps/mobile/app/_layout.tsx`: `SplashScreen.preventAutoHideAsync()`, load Nunito via `useFonts`; once, before the first render (`useState` initializer), read `initialPreferences = readPreferences(supportedLanguageCodes)`, compute the initial language (`initialPreferences.languageCode ?? FALLBACK_LANGUAGE_CODE`; device detection added in T041) and `createI18n(initialLanguage)`; wrap in `SafeAreaProvider` → `I18nextProvider` → `PreferencesProvider initialPreferences` → `ThemeProvider`, render `<Stack />`, hide splash on first layout
- [ ] T028 Run `npm run verify` and confirm T010–T014 pass

**Checkpoint**: Foundation ready — user stories can start.

---

## Phase 3: User Story 1 - Uruchomienie aplikacji na telefonie (Priority: P1) 🎯 MVP

**Goal**: Offline, account-free app with Home („Nowa gra” → „wkrótce”, entry to Settings) and Settings with back navigation, on iOS and Android.

**Independent Test**: In airplane mode launch the build → Home without errors or login; „Nowa gra” shows „wkrótce”; open Settings and return to Home (spec US1).

### Tests for User Story 1 (write first, must fail)

- [ ] T029 [P] [US1] Write `renderRouter` flow test in `apps/mobile/__tests__/flows/homeNavigation.test.tsx`: Home shows header `app.name`; pressing button `home.newGame` shows `home.newGameComingSoon` and stays on `/`; pressing `home.openSettings` navigates to `/settings` (header `settings.title`); pressing `settings.back` returns to `/` (elements located by role + accessible name per specs/001-app-foundation/contracts/ui-screens.md)
- [ ] T030 [P] [US1] Write Maestro flow `apps/mobile/.maestro/launch-offline.yaml`: Android `setAirplaneMode: enabled`, `launchApp` (`clearState: true`), assert `home-title`, tap `home-new-game` → coming-soon text visible, tap `home-open-settings` → `settings-title`, tap `settings-back` → `home-title`; Android only (`runFlow` with `when: platform: Android`): `pressKey: Back` on Home → `assertNotVisible: home-title` (app minimized, no crash), then `launchApp` (`clearState: false`) → `home-title` (US1 AS1–AS4; SC-010). iOS cannot toggle airplane mode in Maestro — there network isolation is covered by the lint gate (T005) and T034

### Implementation for User Story 1

- [ ] T031 [US1] Implement Home in `apps/mobile/app/index.tsx` per contracts/ui-screens.md Home table (testIDs `home-title`, `home-new-game`, `home-open-settings`; `PrimaryButton`s inside `ScreenContainer`); „Nowa gra” shows inline `home.newGameComingSoon` (`accessibilityLiveRegion="polite"`) and calls `AccessibilityInfo.announceForAccessibility`
- [ ] T032 [US1] Implement Settings shell in `apps/mobile/app/settings.tsx`: header text `settings.title` (`testID="settings-title"`, role `header`) and `PrimaryButton` `settings.back` (`testID="settings-back"`) calling `router.back()`
- [ ] T033 [US1] Configure screens in `apps/mobile/app/_layout.tsx`: `index` with `headerShown: false`, `settings` with translated `title`/`headerBackTitle` so native back button and iOS swipe-back work; leave Android hardware back on Home to platform default (US1 AS3, FR-005)
- [ ] T034 [US1] Run `npm run web` and, with Chrome DevTools MCP, execute specs/001-app-foundation/quickstart.md §3 steps 2, 3 and 9 (coming-soon message, navigation, zero network requests); fix any console errors

**Checkpoint**: US1 is fully functional and demoable (MVP).

---

## Phase 4: User Story 2 - Zmiana języka interfejsu (Priority: P1)

**Goal**: Device-based initial language (fallback English), instant PL/EN switching in Settings from the dictionary registry, persisted manual choice.

**Independent Test**: Phone in Polish → UI in Polish; switch to English in Settings → all texts English instantly; restart → still English (spec US2).

### Tests for User Story 2 (write first, must fail)

- [ ] T035 [P] [US2] Write tests in `apps/mobile/__tests__/i18n/resolveDeviceLanguage.test.ts`: `['pl']` → `pl`; `['de']` → `en`; `['de','pl']` → `pl`; `[]` → `en`; region variants (`pl-PL`) map by `languageCode` (FR-009)
- [ ] T036 [P] [US2] Write tests in `apps/mobile/__tests__/preferences/PreferencesProvider.test.tsx`: with data-model.md `AppPreferences.languageCode` = `null` the active language follows the mocked device locale; a stored manual choice wins even when the device locale changes (edge case "user choice has priority")
- [ ] T037 [P] [US2] Write flow test in `apps/mobile/__tests__/flows/switchLanguage.test.tsx`: device `pl` → Home in Polish; Settings → radio `English` → every text on Settings and, after back, on Home is English without remount; re-render router with the same storage → English persists; separate case: device `de`, no stored choice → Home in English (US2 AS1–AS4; SC-002)
- [ ] T038 [P] [US2] Write test in `apps/mobile/__tests__/i18n/thirdLanguage.test.ts`: `buildLanguageRegistry` given en, pl plus a fixture `de` dictionary (`apps/mobile/__tests__/i18n/fixtures/de.json`, `nativeName: "Deutsch"`) lists `Deutsch` and `createI18n('de')` translates from it — no logic changes needed (US2 AS5, SC-005); a fixture dictionary missing `home.newGame` makes `t('home.newGame')` return the English text, never the key or an empty string (FR-011, edge case "missing translation")
- [ ] T039 [P] [US2] Write Maestro flow `apps/mobile/.maestro/switch-language.yaml`: open Settings, tap `settings-language-en`, assert English texts, `launchApp` with `clearState: false`, assert still English; repeat for `settings-language-pl` (US2 AS3–AS4)

### Implementation for User Story 2

- [ ] T040 [US2] Implement `resolveDeviceLanguage(deviceLocales)` in `apps/mobile/src/i18n/resolveDeviceLanguage.ts` (first `languageCode` present in `supportedLanguages`, else `FALLBACK_LANGUAGE_CODE`)
- [ ] T041 [US2] Use `resolveDeviceLanguage(getLocales())` from `expo-localization` for `activeLanguageCode` in `apps/mobile/src/preferences/PreferencesProvider.tsx` and for the initial i18n language in `apps/mobile/app/_layout.tsx`
- [ ] T042 [US2] Add the language group to `apps/mobile/app/settings.tsx`: `SegmentedChoice` labelled `settings.language` (`testID="settings-language"`), options rendered from `supportedLanguages` (label = `nativeName`, `accessibilityLanguage = languageCode`, `testID="settings-language-<code>"`, selected = `activeLanguageCode`) calling `setLanguage` (FR-008, FR-010, FR-012)
- [ ] T043 [US2] With Chrome DevTools MCP on `npm run web`, execute quickstart.md §3 steps 1, 4, 6 (language part), measure with a performance trace the time from tapping `settings-language-en` to the repainted text (< 500 ms, SC-003), and §2 (temporary `de.json` appears as „Deutsch”, `git diff --stat` shows only the dictionary; delete it afterwards)

**Checkpoint**: US1 and US2 work independently.

---

## Phase 5: User Story 3 - Zmiana motywu ciemny/jasny (Priority: P2)

**Goal**: Dark default, instant switch to light across all screens, persisted, no theme flash on start, WCAG AA in both themes.

**Independent Test**: Launch → dark; switch to light → all screens light; restart → light with no dark flash (spec US3).

### Tests for User Story 3 (write first, must fail)

- [ ] T044 [P] [US3] Write flow test in `apps/mobile/__tests__/flows/switchTheme.test.tsx`: with no stored value and system scheme mocked `light`, Home background equals `colors.dark.background` (US3 AS1); Settings → radio `settings.themeLight` → Settings and Home backgrounds equal `colors.light.background` without remount (US3 AS2); with storage pre-filled `themeName: 'light'` the very first render already uses light colors (US3 AS3, FR-015)
- [ ] T045 [P] [US3] Write Maestro flow `apps/mobile/.maestro/switch-theme.yaml`: open Settings, tap `settings-theme-light`, assert option `settings-theme-light` selected, `launchApp` with `clearState: false`, assert still selected; switch back to dark

### Implementation for User Story 3

- [ ] T046 [US3] Add the theme group to `apps/mobile/app/settings.tsx`: `SegmentedChoice` labelled `settings.theme` (`testID="settings-theme"`) with options `dark`/`light` (labels `settings.themeDark`/`settings.themeLight`, `testID="settings-theme-<name>"`, selected = data-model.md `AppPreferences.themeName`) calling `setTheme`
- [ ] T047 [US3] In `apps/mobile/src/theme/ThemeProvider.tsx` sync platform chrome with the active theme: `SystemUI.setBackgroundColorAsync(colors.background)` and `<StatusBar style>` (light content on dark, dark on light)
- [ ] T048 [US3] In `apps/mobile/app/_layout.tsx` apply theme to the stack (`screenOptions.contentStyle`, `headerStyle`, `headerTintColor`, `headerTitleStyle` from tokens) and keep splash visible until the first themed layout so no other theme is ever painted (FR-015)
- [ ] T049 [US3] With Chrome DevTools MCP on `npm run web`, execute quickstart.md §3 steps 5, 6 (theme part, first frame light after reload; performance trace from tapping `settings-theme-light` to repaint < 500 ms, SC-003) and 10 (corrupted `spinzy.preferences` → defaults)

**Checkpoint**: US1–US3 work independently.

---

## Phase 6: User Story 4 - Zautomatyzowana kontrola jakości zmian (Priority: P2)

**Goal**: CI blocks merges on format, lint (hardcoded text, network APIs), typecheck, tests, translation completeness, and builds + E2E on iOS and Android; documented non-interactive commands.

**Independent Test**: Introduce a failing test / hardcoded UI text / missing translation key → `npm run verify` and CI fail with a clear message; revert → green (spec US4).

### Tests for User Story 4 (write first, must fail)

- [ ] T050 [P] [US4] Write test in `apps/mobile/__tests__/i18n/localeCompleteness.test.ts`: every dictionary in `apps/mobile/src/i18n/locales/` validates against the schema moved in T019, `apps/mobile/src/i18n/localeDictionary.schema.json` (data-model.md `LocaleDictionary.nativeName`, `LocaleDictionary.messages`), defines every flattened key of `en.json`, has no extra keys, and uses the same `{{variables}}` per key; failures read `missing key "<key>" in "<languageCode>"` (FR-011, US4 AS3)
- [ ] T051 [P] [US4] Write gate test in `apps/mobile/__tests__/quality-gates/qualityGates.test.ts`: ESLint Node API on `apps/mobile/__tests__/quality-gates/fixtures/HardcodedText.fixture.tsx` reports `i18next/no-literal-string` (JSX text, `accessibilityLabel`, screen `options.title`, `announceForAccessibility` argument), on `fixtures/NonUiStrings.fixture.tsx` (`testID`, `accessibilityRole`, `accessibilityLanguage`, icon `name`, `router.push('/settings')`) reports nothing, on `fixtures/NetworkCall.fixture.tsx` reports the `fetch` restriction, and the completeness checker on `fixtures/locales/` (en + pl missing one key) reports `missing key "<key>" in "pl"` (SC-006)

### Implementation for User Story 4

- [ ] T052 [US4] Implement `findLocaleDictionaryProblems(dictionaries)` using the single schema `apps/mobile/src/i18n/localeDictionary.schema.json` (moved in T019 — no copies) (Ajv schema validation + key/variable comparison against `en`) in `apps/mobile/__tests__/support/localeCompleteness.ts`, plus the fixtures referenced in T051
- [ ] T053 [US4] Create `.github/workflows/ci.yml` (on `pull_request` and `push` to `main`, `concurrency` cancel-in-progress, `timeout-minutes: 20` per job, jobs run in parallel so the whole check stays < 20 min — SC-007; `permissions: contents: read` and no `secrets.*` references — FR-028) with job `quality` on `ubuntu-latest`: `actions/setup-node` (`node-version-file: .nvmrc`, npm cache) → `npm ci` → `npm run format:check` → `npm run lint` → `npm run lint:duplication` → `npm run typecheck` → `npm test` → `npm run web:export`
- [ ] T054 [US4] Create `scripts/build-android-release.sh` (`expo prebuild -p android --no-install` → `./gradlew assembleRelease` with debug signing → copy `.apk` to `apps/mobile/build/`) and `scripts/build-ios-simulator.sh` (`expo prebuild -p ios` → `xcodebuild -configuration Release -sdk iphonesimulator` → copy `.app` to `apps/mobile/build/`), wire them to `build:android:release` / `build:ios:simulator` and `e2e` (`maestro test apps/mobile/.maestro`) in `package.json`; non-interactive, non-zero exit on failure
- [ ] T055 [US4] Add job `android` to `.github/workflows/ci.yml` (`ubuntu-latest`, KVM enabled, Java 17, Gradle cache): `npm ci` → `npm run build:android:release` → `reactivecircus/android-emulator-runner` (API 34) installing the `.apk` and running `npm run e2e`, then `adb shell settings put system font_scale 2.0` and re-running `maestro test apps/mobile/.maestro/launch-offline.yaml` (largest font, US5 AS1) → upload `.apk` artifact
- [ ] T056 [US4] Add job `ios` to `.github/workflows/ci.yml` (`macos-latest`, CocoaPods/DerivedData cache): `npm ci` → `npm run build:ios:simulator` → boot simulator, `xcrun simctl install` → install Maestro → `npm run e2e` → upload zipped `.app` artifact
- [ ] T057 [P] [US4] Write `README.md` documenting prerequisites (quickstart.md "Wymagania wstępne"), every command from contracts/developer-commands.md, the web + Chrome DevTools MCP verification path, and the one-time human step `sudo xcode-select -s /Applications/Xcode.app`; then verify it in a fresh `git clone` in a temp directory: `npm ci`, `npm run verify`, `npm run web` and the start → settings → language and theme flow via Chrome DevTools MCP succeed without human interaction (SC-008); delete the temp clone
- [ ] T058 [US4] Execute quickstart.md §1 negative checks locally (hardcoded `<Text>`, removed `pl.json` key, broken assertion, duplicated component — each must fail with the expected message, then `git checkout -- .`), push the branch, open a PR with `gh pr create`, confirm jobs `quality`, `android`, `ios` are green and each < 20 min, then require them on `main` via `gh api` branch protection if permissions allow (US4 AS1–AS5, SC-006, SC-007)

**Checkpoint**: Every change is gated automatically.

---

## Phase 7: User Story 5 - Dostępność fundamentu (Priority: P3)

**Goal**: Large-font, screen-reader and reduced-motion users can fully use Home and Settings.

**Independent Test**: Largest system font + screen reader on → navigate Home and Settings, change language and theme; reduce motion → no transition animations (spec US5).

### Tests for User Story 5 (write first, must fail)

- [ ] T059 [P] [US5] Write tests in `apps/mobile/__tests__/ui/PrimaryButton.test.tsx`: role `button`, accessible name equals passed label, flattened style `minHeight`/`minWidth` ≥ data-model.md `ThemeTokens.minimumTouchTarget`, no `maxFontSizeMultiplier` set (FR-019, FR-020)
- [ ] T060 [P] [US5] Write tests in `apps/mobile/__tests__/ui/SegmentedChoice.test.tsx`: group role `radiogroup` with label, options role `radio`, exactly one `selected`, selected option renders the check-mark icon (not color only), each option ≥ touch target (FR-022)
- [ ] T061 [P] [US5] Write tests in `apps/mobile/__tests__/accessibility/useReducedMotion.test.ts`: returns initial `AccessibilityInfo.isReduceMotionEnabled()` value and updates on `reduceMotionChanged`; listener removed on unmount
- [ ] T062 [P] [US5] Write flow test in `apps/mobile/__tests__/flows/accessibility.test.tsx`: in both `en` and `pl`, every pressable on Home and Settings has a non-empty accessible name from the active dictionary; language and theme radios expose `selected`; with reduce motion mocked on, the stack is rendered with `animation: 'none'`; with the largest font scale, no `Text` on Home and Settings sets `numberOfLines`, `allowFontScaling={false}` or `maxFontSizeMultiplier`, and both screens render inside a `ScrollView` (US5 AS1–AS3)

### Implementation for User Story 5

- [ ] T063 [US5] Implement `useReducedMotion()` in `apps/mobile/src/accessibility/useReducedMotion.ts`
- [ ] T064 [US5] Use `useReducedMotion()` in `apps/mobile/app/_layout.tsx` to set `screenOptions.animation = 'none'` when enabled (FR-023)
- [ ] T065 [US5] Audit `apps/mobile/src/ui/PrimaryButton.tsx`, `apps/mobile/src/ui/SegmentedChoice.tsx`, `apps/mobile/src/ui/ScreenContainer.tsx`, `apps/mobile/app/index.tsx` and `apps/mobile/app/settings.tsx` for font scaling: no fixed text heights, `flexShrink`/wrapping for long labels, content scrollable at largest font (US5 AS1, edge case long translations)
- [ ] T066 [US5] With Chrome DevTools MCP execute quickstart.md §3 steps 7 (a11y tree snapshot: names in current language, `selected`/`checked` states) and 8 (`prefers-reduced-motion: reduce` → no transition animation)

**Checkpoint**: All user stories independently functional.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Native end-to-end validation and success-criteria measurements.

- [ ] T067 [P] Verify layout edge cases on web via Chrome DevTools MCP device emulation: 320 pt width, large phone, temporarily lengthened translation strings (wrap, no overlap), safe-area insets; fix in `apps/mobile/src/ui/*.tsx` if needed
- [ ] T068 Run quickstart.md §4 on Android: install Android SDK/emulator and Maestro per quickstart prerequisites, `npm run build:android:release`, `npm run e2e`; check hardware back on Home minimizes the app (US1 AS3), largest font (US5 AS1), 10 restarts incl. emulator reboot keep language/theme (SC-004), cold start < 3 s via `adb shell am start -W` (SC-001); repeat install + cold start on a physical Android device over `adb` — if none is connected, ask the human once to connect one with USB debugging (constitution VIII) (SC-001)
- [ ] T069 Run quickstart.md §4 on iOS simulator (`npm run build:ios:simulator`, `npm run e2e`); 10 restarts incl. `xcrun simctl shutdown`/`boot` keep language/theme (SC-004); cold start from `xcrun simctl launch` to `home-title` visible < 3 s (SC-001); largest Dynamic Type via `xcrun simctl ui booted content_size accessibility-extra-extra-extra-large` then re-run `launch-offline.yaml` (US5 AS1); on Home perform a left-edge swipe (Maestro `swipe` from 0%,50% to 80%,50%) and assert `home-title` still visible and no crash (US1 AS3 iOS); if `xcode-select` still points to CommandLineTools, ask the human once to run `sudo xcode-select -s /Applications/Xcode.app`, then finish autonomously (constitution VIII)
- [ ] T070 Final `npm run verify`, `npm run lint:duplication` and `npm run web:export`; remove dead code/unused keys, confirm no `eslint-disable` without justification; run an agent code review (code-review agent) of the full diff against `.specify/memory/constitution.md` — including "no comments describing *what* the code does" — and fix findings; re-check plan.md Constitution Check table still holds

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: none
- **Foundational (Phase 2)**: depends on Setup — BLOCKS all stories
- **US1 (Phase 3)**: depends on Foundational
- **US2 (Phase 4)** and **US3 (Phase 5)**: depend on Foundational and on US1's `apps/mobile/app/settings.tsx` shell (T032); otherwise independent of each other
- **US4 (Phase 6)**: depends on Foundational; CI jobs `android`/`ios` (T055–T056) need the Maestro flows from US1–US3 to be meaningful; T050–T054, T057 can start right after Foundational
- **US5 (Phase 7)**: depends on Foundational; T062 asserts on Settings radios, so it needs US2 + US3
- **Polish (Phase 8)**: depends on all stories

### Story Completion Order

```text
Setup → Foundational → US1 (MVP) → { US2, US3 } → US5
                     ↘ US4 (quality, scripts, README) ──→ US4 native jobs after US1–US3 flows
All → Polish
```

### Within Each User Story

- Tests first, confirmed failing (constitution III)
- Pure logic → providers → screens → verification on running app
- Tasks editing the same file (`apps/mobile/app/_layout.tsx`, `apps/mobile/app/settings.tsx`, `.github/workflows/ci.yml`) are sequential

### Parallel Opportunities

- Setup: T003–T008 in parallel after T001–T002
- Foundational: tests T010–T014 in parallel; then T015, T016, T019, T024–T026 in parallel
- US2 and US3 can be built in parallel after US1 (only `settings.tsx` edits T042/T046 must be serialized)
- US4 T050–T054 and T057 in parallel with US2/US3
- Every story's test tasks marked [P] run in parallel

---

## Parallel Example: User Story 1

```bash
# Tests together:
Task: "T029 [US1] renderRouter flow test in apps/mobile/__tests__/flows/homeNavigation.test.tsx"
Task: "T030 [US1] Maestro flow apps/mobile/.maestro/launch-offline.yaml"
```

## Parallel Example: User Story 2

```bash
Task: "T035 [US2] apps/mobile/__tests__/i18n/resolveDeviceLanguage.test.ts"
Task: "T036 [US2] apps/mobile/__tests__/preferences/PreferencesProvider.test.tsx"
Task: "T037 [US2] apps/mobile/__tests__/flows/switchLanguage.test.tsx"
Task: "T038 [US2] apps/mobile/__tests__/i18n/thirdLanguage.test.ts"
Task: "T039 [US2] apps/mobile/.maestro/switch-language.yaml"
```

## Parallel Example: User Story 3

```bash
Task: "T044 [US3] apps/mobile/__tests__/flows/switchTheme.test.tsx"
Task: "T045 [US3] apps/mobile/.maestro/switch-theme.yaml"
```

## Parallel Example: User Story 4

```bash
Task: "T050 [US4] apps/mobile/__tests__/i18n/localeCompleteness.test.ts"
Task: "T051 [US4] apps/mobile/__tests__/quality-gates/qualityGates.test.ts"
Task: "T057 [US4] README.md"
```

## Parallel Example: User Story 5

```bash
Task: "T059 [US5] apps/mobile/__tests__/ui/PrimaryButton.test.tsx"
Task: "T060 [US5] apps/mobile/__tests__/ui/SegmentedChoice.test.tsx"
Task: "T061 [US5] apps/mobile/__tests__/accessibility/useReducedMotion.test.ts"
Task: "T062 [US5] apps/mobile/__tests__/flows/accessibility.test.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 Setup → Phase 2 Foundational
2. Phase 3 US1 → validate on web (T034) → **stop and demo**: offline app with Home and Settings

### Incremental Delivery

1. US1 → MVP
2. US2 (language) → validate independently
3. US3 (theme) → validate independently
4. US4 (CI quality, scripts, then native CI jobs) → every change gated
5. US5 (accessibility) → validate independently
6. Polish: native validation and success-criteria measurements

### Parallel Agent Strategy

After Foundational + US1: agent A → US2, agent B → US3, agent C → US4 (T050–T054, T057);
then US5 and native CI jobs; serialize edits to shared files listed above.

---

## Notes

- [P] = different files, no dependency on incomplete tasks
- Constrained fields are canonical in data-model.md; tasks cite `Entity.field` instead of restating rules
- Commit after each task or logical group; never weaken a failing gate to make it pass
