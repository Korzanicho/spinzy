# Research: Fundament aplikacji mobilnej (001)

**Data**: 2026-12-12 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

Każda decyzja: **Decision / Rationale / Alternatives considered**. Wszystkie pozycje
„NEEDS CLARIFICATION” z Technical Context są tu rozstrzygnięte.

---

## R1. Stack mobilny (pytanie otwarte #8)

**Decision**: Expo (zarządzany workflow z Continuous Native Generation) na React Native,
TypeScript w trybie `strict`. Wersja: najnowszy stabilny Expo SDK w chwili implementacji
(stan na 2026-12: **SDK 58**, React Native 0.88, React 19.3; tylko New Architecture),
przypięty w `package.json`.

**Rationale**:
- Jeden kod dla iOS i Android (FR-001), przy MVP budowanym głównie przez agentów AI
  (założenie do #8) — jedna baza testów, jeden język.
- TypeScript = ten sam język co prototyp `design/` (Next.js) i najpewniej panel admina
  (etapy 014–015), więc czysta logika (silnik szablonów 003) może być pakietem TS
  współdzielonym przez aplikację i panel (FR-027).
- Cel `web` (react-native-web) pozwala agentowi przeklikać aplikację w Chrome przez MCP
  bez fizycznego urządzenia (FR-026, zasada VIII); natywnie — Maestro na emulatorze/
  symulatorze.
- Dojrzałe wsparcie i18n (`expo-localization`), dostępności (role/stany/skalowanie czcionek
  RN), offline (bundle JS osadzony w buildzie release), font osadzany w buildzie.
- CNG (`expo prebuild`) — katalogi `ios/` i `android/` są generowane, nie commitowane:
  mniej kodu do utrzymania (zasada II).

**Alternatives considered**:
- **Flutter** — dobre UI i testy, ale Dart nie jest współdzielony z panelem webowym
  (FR-027) i brak sensownej ścieżki przeklikania przez przeglądarkę dla agenta.
- **Natywnie (Swift + Kotlin)** — dwie bazy kodu, podwójne testy i koszt; sprzeczne z KISS
  i założeniem #8.
- **Kotlin Multiplatform / Compose MP** — współdzielenie logiki z panelem TS wymagałoby
  Kotlin/JS; mniejszy ekosystem dla agentów.
- **Goły React Native CLI (bez Expo)** — więcej ręcznej konfiguracji natywnej; Expo daje
  CNG, config pluginy i oficjalną ścieżkę Maestro.

## R2. Minimalne wersje systemów

**Decision**: Wynikają z przypiętego Expo SDK — dla SDK 58: **iOS 16.4+**, **Android 7.0+
(API 24)**, target/compile API zgodnie z SDK (36+).

**Rationale**: Najszerszy zasięg bez własnej konfiguracji natywnej; aktualizacja razem z SDK.

**Alternatives considered**: Podniesienie minimum (np. iOS 17) — brak wymagania, które by
to uzasadniało na tym etapie.

## R3. Nawigacja

**Decision**: **Expo Router** (routing plikowy na React Navigation, stos natywny),
typed routes włączone. Trasy: `/` (Home), `/settings` (Settings). Animacja przejść
`none`, gdy włączone systemowe ograniczenie ruchu (FR-023).

**Rationale**: Domyślne dla Expo; natywne zachowanie „wstecz” na Androidzie i gest
przesunięcia na iOS (FR-005); nowy ekran = nowy plik w `app/` (rozszerzalność bez
przebudowy); działa na web (FR-026); `expo-router/testing-library` daje test przepływu
w Jest.

**Alternatives considered**: React Navigation bezpośrednio — więcej kodu konfiguracji
przy tych samych możliwościach.

## R4. i18n — słowniki jako dane

**Decision**:
- Biblioteka: **i18next + react-i18next** (fallback `en`, interpolacja, reguły liczby
  mnogiej przez `Intl.PluralRules` — potrzebne w etapach 004+).
- Słowniki: pliki JSON `apps/mobile/src/i18n/locales/<kod>.json` zgodne ze schematem
  [apps/mobile/src/i18n/localeDictionary.schema.json](../../apps/mobile/src/i18n/localeDictionary.schema.json);
  każdy zawiera `nativeName` (FR-012) i `messages`.
- Rejestr języków odkrywa słowniki automatycznie przez `require.context` (Metro, włączone
  przez Expo Router; w Jest — transform `babel-plugin-require-context-hook` tylko w
  środowisku testowym). Lista języków w UI = lista słowników (FR-008, SC-005).
- Typy kluczy: `en.json` (język zapasowy) jest źródłem typu kluczy przez augmentację
  `i18next` `CustomTypeOptions` → literówka w `t('...')` = błąd typecheck.
- Wykrywanie języka urządzenia: `expo-localization` `getLocales()` → pierwszy obsługiwany
  `languageCode`, inaczej `en` (FR-009).

**Rationale**: Standard de facto, mały koszt, obsługuje wszystkie wymagania bez własnego
kodu formatowania. JSON pozwala w przyszłości dostarczać słowniki zdalnie (zasada V).

**Alternatives considered**:
- Własny moduł `translate()` — mniej zależności, ale ręczny fallback, interpolacja i
  pluralizacja = reimplementacja (zasada II przeciw).
- FormatJS/`react-intl` — ICU MessageFormat mocniejszy, ale cięższy; i18next wystarczy,
  decyzję o ICU dla treści zadań podejmuje etap 002/003.
- `expo-localization` + `i18n-js` — słabsze typowanie kluczy i mniejszy ekosystem.

## R5. Wykrywanie zahardkodowanych tekstów i kompletności tłumaczeń (FR-011, FR-024)

**Decision**:
- **Zahardkodowany tekst**: `eslint-plugin-i18next` reguła `no-literal-string`
  (tekst JSX, atrybuty `accessibilityLabel`, `accessibilityHint`, `title`, `placeholder`,
  właściwości `options.title`/`headerBackTitle` ekranów oraz argumenty
  `AccessibilityInfo.announceForAccessibility`/`Alert.alert`) jako błąd na `app/**`
  i `src/**/*.tsx`; wartości nie-UI (`testID`, `accessibilityRole`,
  `accessibilityLanguage`, `name` ikon, `href`, `style`, `nativeID`, ścieżki tras/importów)
  wykluczone w konfiguracji — bez lokalnych `eslint-disable`; fixture negatywny w teście
  bramki dowodzi braku fałszywych alarmów. Dodatkowo test bramki uruchamia
  ESLint na celowo błędnym fixture i oczekuje porażki (SC-006).
- **Kompletność kluczy**: test Jest `every locale defines every key of the fallback
  locale` porównuje spłaszczone klucze każdego słownika z `en.json` i zgłasza
  `brakujący klucz + kod języka`; dodatkowo walidacja schematu JSON słownika.
- **Runtime**: brak klucza → i18next zwraca tekst z `en` (FR-011); `saveMissing`
  wyłączone, w trybie dev log ostrzeżenia.

**Rationale**: Bramki deterministyczne, czytelne komunikaty dla agenta (zasada VIII).

**Alternatives considered**: `i18next-parser` (ekstrakcja kluczy) — przydatny przy wielu
plikach; YAGNI na 2 ekrany. Własna reguła ESLint — niepotrzebna, plugin pokrywa przypadek.

## R6. Lokalny zapis preferencji i brak „mignięcia” motywu (FR-015–FR-018)

**Decision**: **react-native-mmkv** (synchroniczny odczyt; na web fallback do
`localStorage`) opakowany w moduł `preferencesStorage` z jednym kluczem
`spinzy.preferences` (JSON z `schemaVersion`). Odczyt synchroniczny przed pierwszym
renderem → pierwsza klatka już w zapisanym motywie. Walidacja przez predykaty typu;
nieprawidłowa wartość → domyślna (FR-017). Usunięcie wszystkich danych = `clearAll()`
(FR-018). Błąd zapisu (np. brak miejsca) jest łapany; stan pozostaje w pamięci.

Ekran powitalny systemu (splash) ma neutralny kolor tła `ink` (#171423) i jest
ukrywany po pierwszej klatce aplikacji; `expo-system-ui` ustawia kolor tła widoku
głównego na kolor motywu, aby uniknąć białego/ciemnego paska przy przejściu.

**Rationale**: Asynchroniczny storage wymaga przetrzymywania splash do odczytu
i komplikuje start; MMKV jest synchroniczny, szybki i wspiera `clearAll`. Działa
w dev buildach Expo (nie w Expo Go — i tak nie używamy Expo Go, bo potrzebujemy CNG).

**Alternatives considered**:
- `@react-native-async-storage/async-storage` — asynchroniczny; wymaga trzymania splash
  i stanu „ładowanie”.
- `expo-sqlite/kv-store` — synchroniczny, ale na web wymaga nagłówków COOP/COEP (WASM),
  co komplikuje weryfikację przez przeglądarkę.
- `expo-secure-store` — przeznaczony na sekrety, limit rozmiaru, brak web.

## R7. Motyw i tokeny wizualne (FR-013, FR-014, FR-021)

**Decision**: Jedno źródło tokenów `apps/mobile/src/theme/tokens.ts` (kolory semantyczne
per motyw, typografia, promienie, odstępy, `minimumTouchTarget = 48`), `ThemeProvider`
(React context) + `useTheme()`, style przez `StyleSheet` tworzone z tokenów. Font
**Nunito** (jak w prototypie) osadzony w buildzie przez config plugin `expo-font`
(`@expo-google-fonts/nunito`) — bez pobierania z sieci.

Paleta z prototypu (`design/app/globals.css`) zmierzona pod WCAG AA (kontrast vs tło):

| Token | Ciemny | Kontrast | Jasny (prototyp) | Kontrast | Jasny (docelowy) |
|-------|--------|----------|------------------|----------|------------------|
| foreground | #f9f8ff | 17.6 | #171827 | 15.6 | bez zmian |
| muted | #aaaabe | 8.2 | #626477 | 5.2 | bez zmian |
| accentPink (tekst) | #f477b1 | 7.2 | #d83280 | **3.98 ✗** | przyciemniony do ≥4.5 (np. #c0246c) |
| accentBlue (tekst) | #8495ff | 6.8 | #5265e0 | **4.34 ✗** | przyciemniony do ≥4.5 (np. #4456d6) |
| accentLime | #c9ef79 | 14.3 | #91c63a | **1.8 ✗** | tylko jako wypełnienie z tekstem `ink` (8.9) |
| line | #35364a | 1.6 | #d5d5e2 | 1.3 | dekoracja; kontury kontrolek osobnym tokenem ≥3:1 |

Tekst na wypełnieniach akcentów: token `onAccent` per motyw — ciemny `ink` (#171423;
7.0 na różowym, 6.7 na niebieskim), jasny `#ffffff` (5.7 na #c0246c, 5.9 na #4456d6;
`ink` dałby tylko 3.2/3.1 ✗). Na `accentLime` zawsze `onAccentLime` = `ink` (13.9 ciemny,
8.9 jasny; biały dałby 2.0 ✗).
Konkretne wartości docelowe ustala implementacja; test jednostkowy liczy kontrast wszystkich
par `tekst/tło` zdefiniowanych w tokenach i wymaga ≥4.5:1 (tekst) oraz ≥3:1 (kontury
kontrolek i ikony) — SC-009.

**Rationale**: Bez biblioteki stylów (YAGNI); tokeny jako TS dają typowanie i jedno źródło.
Pomiar pokazał, że jasny wariant prototypu nie spełnia AA — korekta jest wymagana przez FR-021.

**Alternatives considered**: NativeWind/Tailwind (bliżej prototypu, ale dodatkowa warstwa
kompilacji), Tamagui/Unistyles (potężne, nadmiarowe na 2 ekrany).

## R8. Dostępność (FR-019–FR-023)

**Decision**: Komponenty bazowe w `src/ui/` (`PrimaryButton`, `SegmentedChoice`,
`ScreenContainer`) wymuszają: `minHeight/minWidth = minimumTouchTarget`,
`accessibilityRole`, `accessibilityState.selected` dla wyboru (znaczenie nie tylko
kolorem — dodatkowo ikona zaznaczenia), etykiety z i18n. `ScreenContainer` = `SafeAreaView`
+ `ScrollView` (skalowanie czcionek bez obcinania, FR-020); brak `maxFontSizeMultiplier`
poza uzasadnionymi wyjątkami. Ograniczenie ruchu: `AccessibilityInfo.isReduceMotionEnabled`
+ nasłuch zmian → `animation: 'none'` w stosie.

**Rationale**: Wbudowane API RN, zero dodatkowych zależności; zasady w jednym miejscu.

**Alternatives considered**: `eslint-plugin-react-native-a11y` — rozważyć w 007, gdy przybędzie
komponentów; na 2 ekrany wystarczą testy komponentów.

## R9. Strategia testów (zasada III, FR-024)

**Decision**:
- **Unit/komponenty**: Jest (`jest-expo` preset) + `@testing-library/react-native`.
  Logika: wybór języka startowego, walidacja/odczyt/zapis preferencji, rejestr słowników,
  kontrast tokenów.
- **Integracja przepływu**: `expo-router/testing-library` `renderRouter` — start →
  ustawienia → zmiana języka i motywu → powrót (szybko, w każdym PR).
- **E2E natywne**: **Maestro** flows w `apps/mobile/.maestro/` na buildzie release
  (bundle osadzony, bez Metro) — Android emulator i iOS simulator.
- **Weryfikacja agentowa**: build web (`expo export -p web` / `expo start --web`)
  przeklikiwany przez Chrome DevTools MCP; natywnie Maestro CLI / Maestro MCP.

**Rationale**: Piramida testów: szybkie testy Jest pokrywają logikę i przepływ, Maestro
potwierdza zachowanie na prawdziwych platformach; brak drugiego frameworka E2E na web
(YAGNI) — web służy do ręcznej weryfikacji agentowej i smoke buildu.

**Alternatives considered**: Detox (szybszy, ale trudniejsza konfiguracja z CNG
i flaky na CI), Playwright na web jako gate (duplikacja flow z Maestro).

## R10. CI i bramki jakości (FR-024, FR-028, SC-007)

**Decision**: **GitHub Actions**, bez sekretów i kont zewnętrznych, workflow
`.github/workflows/ci.yml` uruchamiany na `pull_request` i `push` do `main`;
równoległe joby:
1. `quality` (ubuntu): `npm ci` → `format:check` → `lint` (w tym hardcoded strings) →
   `typecheck` → `test` (unit + integracja + kompletność tłumaczeń + bramki fixture) →
   `expo export -p web` (smoke) → `lint:duplication` (`jscpd`, próg 0 na `app/**`
   i `src/**` — bramka „brak nieuzasadnionej duplikacji”, zasada II).
2. `android` (ubuntu): `expo prebuild -p android` → `gradlew assembleRelease`
   (podpis debug) → emulator (`reactivecircus/android-emulator-runner`, KVM) → Maestro;
   artefakt `.apk`.
3. `ios` (macos): `expo prebuild -p ios` → `xcodebuild` Release dla symulatora → Maestro
   na symulatorze; artefakt `.app` (zip).

Cache: npm, Gradle, CocoaPods/DerivedData. Ochrona gałęzi `main` wymaga wszystkich
trzech jobów (ustawienie repo — jednorazowo przez agenta `gh api`, jeśli ma uprawnienia).
Joby są równoległe, każdy z `timeout-minutes: 20`, więc pełna kontrola mieści się
w < 20 min (SC-007). `permissions: contents: read`, brak odwołań do `secrets.*` (FR-028).
Bramka „brak komentarzy opisujących *co* robi kod” nie jest automatyzowalna
deterministycznie — egzekwuje ją agent code review przeciw konstytucji (T070).

`jscpd` (dev-only): jedyne dojrzałe narzędzie wykrywające duplikację dla TS/TSX
bez usługi zewnętrznej; ESLint nie ma odpowiednika. Odrzucone: SonarQube/SonarCloud
(konto i sekret).

**Rationale**: Zero kont i sekretów (FR-028, zasada VIII — brak kroku dla człowieka);
artefakty uruchamialne na emulatorze/symulatorze (US4 AS4).

**Alternatives considered**: EAS Build/Workflows (oficjalne Maestro, ale wymaga konta
Expo i `EXPO_TOKEN` — krok ludzki; można dodać w etapie 027 do dystrybucji),
Bitrise/Codemagic (dodatkowe konto).

## R11. Struktura repozytorium i współdzielenie logiki (FR-027)

**Decision**: **npm workspaces**: root `package.json` (`workspaces: ["apps/*",
"packages/*"]`), aplikacja w `apps/mobile`. Katalog `packages/` powstaje dopiero
w etapie 003 (silnik szablonów jako czysty pakiet TS); wspólne `tsconfig.base.json`,
`eslint.config.mjs`, `.prettierrc` w root. Menedżer pakietów: **npm** (wbudowany w Node,
domyślnie wspierany przez Expo w monorepo; brak dodatkowego narzędzia).

**Rationale**: Przeniesienie aplikacji do podkatalogu później zmieniałoby ścieżki CI,
Maestro i natywne — tani koszt teraz, drogi później. Pakietów nie tworzymy na zapas (YAGNI).

**Alternatives considered**: Aplikacja w root (prościej dziś, ale panel admina 014 i pakiet
003 wymusiłyby restrukturyzację); pnpm/Turborepo (dodatkowe narzędzia bez bieżącej potrzeby;
Expo z pnpm wymaga `node-linker=hoisted`).

## R12. Prywatność i brak sieci (FR-029, SC-010)

**Decision**: Brak zależności sieciowych (bez `expo-updates`, analityki, crash reportingu).
ESLint `no-restricted-globals`/`no-restricted-imports` blokuje `fetch`, `XMLHttpRequest`,
`WebSocket` w `apps/mobile/app` i `src`. E2E uruchamia build release (bundle osadzony —
brak połączenia z Metro); Maestro flow startuje w trybie samolotowym na Androidzie
(`setAirplaneMode`).

**Rationale**: Najprostsza gwarancja „0 żądań”: nie ma kodu, który by je wykonywał.

**Alternatives considered**: Proxy przechwytujące ruch w E2E — nadmiarowe na tym etapie.

## R13. Marka i identyfikatory (pytanie #9)

**Decision**: Nazwa wyświetlana „Spinzy” w słownikach (`app.name`) i w `app.config.ts`
(stała `APP_DISPLAY_NAME`); identyfikatory robocze `com.spinzy.app` (iOS bundle id,
Android package) w jednym miejscu konfiguracji. Ikona/splash — placeholder z
`design/public/`.

**Rationale**: Zmiana marki = edycja konfiguracji i słowników, bez zmian logiki.

**Alternatives considered**: Brak — decyzja tymczasowa zgodnie z założeniem spec.

## R14. Środowisko lokalne agenta (FR-025, SC-008)

**Decision**: Node LTS przypięty w `.nvmrc` (24) i `engines` (`>=22.13`). Udokumentowane
skrypty npm w root (patrz [contracts/developer-commands.md](./contracts/developer-commands.md)).
Stan bieżącej maszyny: Xcode zainstalowany, ale `xcode-select` wskazuje CommandLineTools
(wymagane jednorazowe `sudo xcode-select -s /Applications/Xcode.app` — krok człowieka,
uprawnienia admin), brak Android SDK (agent może zainstalować `brew install --cask
android-commandlinetools` + `sdkmanager`), brak Maestro (`brew install maestro` lub
skrypt instalacyjny). Ścieżka zawsze dostępna bez SDK natywnych: web + Chrome DevTools MCP.

**Rationale**: Zasada VIII — człowiek tylko tam, gdzie wymagane uprawnienia.

**Alternatives considered**: Dev container — nie obsługuje symulatora iOS.
