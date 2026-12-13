# Contract: UI screens (etap 001)

Kontrakt dla testów (Jest/`renderRouter`, Maestro) i weryfikacji agentowej (Chrome DevTools
MCP na web). Selekcja elementów: najpierw po roli + dostępnej nazwie (z i18n), `testID`
tylko jako stabilny uchwyt dla Maestro. Teksty — klucze z [data-model.md §2](../data-model.md#2-localedictionary--słownik-tłumaczeń).

## Trasy

| Trasa | Ekran | Plik |
|-------|-------|------|
| `/` | Home | `apps/mobile/app/index.tsx` |
| `/settings` | Settings | `apps/mobile/app/settings.tsx` |

Layout: `apps/mobile/app/_layout.tsx` — providery (preferencje, i18n, motyw, safe area),
stos nawigacji, `animation: 'none'` przy ograniczeniu ruchu, orientacja pionowa.

## Home (`/`)

| Element | testID | Rola a11y | Etykieta (klucz) | Zachowanie |
|---------|--------|-----------|------------------|------------|
| Kontener ekranu | `home-screen` | — | — | Tło `colors.background` aktywnego motywu. |
| Nazwa aplikacji | `home-title` | `header` | `app.name` | — |
| Przycisk „Nowa gra” | `home-new-game` | `button` | `home.newGame` | Pokazuje komunikat `home.newGameComingSoon` (ogłaszany czytnikowi ekranu); brak nawigacji. |
| Komunikat „wkrótce” | `home-coming-soon` | tekst (`accessibilityLiveRegion="polite"`) | `home.newGameComingSoon` | Widoczny po naciśnięciu „Nowa gra”. |
| Wejście do ustawień | `home-open-settings` | `button` | `home.openSettings` | `router.push('/settings')`. |

Systemowe „wstecz” na Home: Android — domyślne zachowanie platformy (wyjście/minimalizacja);
iOS — brak akcji.

## Settings (`/settings`)

| Element | testID | Rola a11y | Etykieta (klucz) | Stan a11y |
|---------|--------|-----------|------------------|-----------|
| Kontener ekranu | `settings-screen` | — | — | Tło `colors.background` aktywnego motywu. |
| Tytuł | `settings-title` | `header` | `settings.title` | — |
| Powrót | `settings-back` | `button` | `settings.back` | Natywny przycisk nagłówka/gest też wraca. |
| Grupa języka | `settings-language` | `radiogroup` | `settings.language` | — |
| Opcja języka `<code>` | `settings-language-<code>` | `radio` | `nativeName` słownika (`accessibilityLanguage = <code>`) | `selected` dla aktywnego |
| Grupa motywu | `settings-theme` | `radiogroup` | `settings.theme` | — |
| Opcja motywu `<name>` | `settings-theme-<name>` | `radio` | `settings.themeDark` / `settings.themeLight` | `selected` dla aktywnego |

Opcje języka renderowane z rejestru słowników (nie z listy w kodzie). Wybór oznaczony
kolorem **i** ikoną zaznaczenia (FR-022).

## Wymagania wspólne

- Każdy element interaktywny ≥ 48×48 (FR-019); treść w `ScrollView` w obrębie safe area.
- Zmiana języka/motywu widoczna < 0,5 s, bez restartu (SC-002, SC-003).
- Brak tekstu poza słownikami, łącznie z etykietami a11y (FR-007).

## Scenariusze E2E (Maestro, `apps/mobile/.maestro/`)

| Flow | Pokrywa |
|------|---------|
| `launch-offline.yaml` | US1 AS1–AS2, AS4; SC-010 (Android: tryb samolotowy) |
| `switch-language.yaml` | US2 AS3–AS4 (restart przez `launchApp` z `clearState: false`) |
| `switch-theme.yaml` | US3 AS2–AS3 |
