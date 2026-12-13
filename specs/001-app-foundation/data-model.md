# Data Model: Fundament aplikacji mobilnej (001)

**Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

Wszystkie dane są lokalne (FR-016, FR-029). Nazwy w kodzie po angielsku, w języku domeny
(zasada I).

---

## 1. AppPreferences — preferencje aplikacji

Przechowywane pod kluczem `spinzy.preferences` (JSON) w `preferencesStorage` (MMKV).
Kontrakt zapisu: [contracts/preferences-storage.md](./contracts/preferences-storage.md).

| Pole | Typ | Domyślnie | Reguły |
|------|-----|-----------|--------|
| `schemaVersion` | `1` (literal) | `1` | Inna wartość → cały zapis ignorowany, domyślne (FR-017). |
| `languageCode` | `LanguageCode \| null` | `null` | `null` = podążaj za językiem urządzenia. Kod spoza rejestru słowników → traktowany jak `null`. |
| `themeName` | `'dark' \| 'light'` | `'dark'` | Inna wartość → `'dark'` (FR-013, FR-017). |

**Walidacja** (każde pole osobno — uszkodzone jedno pole nie kasuje drugiego):
- JSON nieparsowalny / nie-obiekt / zły `schemaVersion` → `DEFAULT_PREFERENCES`.
- `languageCode` nieobsługiwany → `null`.
- `themeName` nieobsługiwany → `'dark'`.

**Pochodne (nie zapisywane)**:
- `activeLanguageCode = languageCode ?? resolveDeviceLanguage(deviceLocales)`
  - `resolveDeviceLanguage`: pierwszy `languageCode` z listy lokalizacji urządzenia, który
    jest w rejestrze słowników; inaczej `FALLBACK_LANGUAGE_CODE = 'en'` (FR-009).
- Wybór ręczny ma pierwszeństwo przed zmianą języka/motywu systemu (edge case).

**Przejścia stanu**:

```text
[brak zapisu] --start--> {languageCode: null, themeName: 'dark'}
{…} --wybór języka X w ustawieniach--> {languageCode: X, …}       (zapis natychmiast)
{…} --wybór motywu Y w ustawieniach--> {…, themeName: Y}          (zapis natychmiast)
{…} --usuń wszystkie dane (etap 007)--> [brak zapisu]              (clearAll)
zapis nieudany (np. brak miejsca) --> stan w pamięci bez zmian, aplikacja działa dalej
```

Rozszerzenia w etapie 007 (dźwięki, haptyka, czas obrotu…) dodają pola z wartościami
domyślnymi; podniesienie `schemaVersion` tylko przy zmianie niekompatybilnej.

## 2. LocaleDictionary — słownik tłumaczeń

Plik `apps/mobile/src/i18n/locales/<languageCode>.json`, schemat:
[apps/mobile/src/i18n/localeDictionary.schema.json](../../apps/mobile/src/i18n/localeDictionary.schema.json).

| Pole | Typ | Reguły |
|------|-----|--------|
| `languageCode` (z nazwy pliku) | `string` BCP 47 (2–3 litery, opcjonalnie region), wzorzec `^[a-z]{2,3}(-[A-Z]{2})?$` | Unikalny; zgodny z nazwą pliku. Nieprawidłowy lub zduplikowany kod → błąd budowy rejestru (`buildLanguageRegistry`). |
| `nativeName` | `string` | Niepusty; nazwa języka we własnym języku (FR-012). |
| `messages` | zagnieżdżony obiekt `klucz → string` | Klucze w `camelCase`, grupowane per ekran/obszar (`home.*`, `settings.*`, `common.*`). |

**Reguły**:
- `en` = `FALLBACK_LANGUAGE_CODE`, źródło typu kluczy (i18next `CustomTypeOptions`).
- Każdy słownik MUSI zawierać wszystkie klucze `en` (bramka CI — test kompletności,
  komunikat: `missing key "<key>" in "<languageCode>"`, FR-011, SC-006).
- Klucze nadmiarowe (nieobecne w `en`) też są błędem (nieużywany tekst).
- Wartości mogą zawierać interpolację i18next `{{name}}`; zestaw zmiennych w danym kluczu
  musi być identyczny we wszystkich językach.

**Rejestr języków** (`supportedLanguages`): lista `{languageCode, nativeName}` budowana
automatycznie ze wszystkich plików słowników, posortowana po `nativeName` — źródło listy
wyboru w Ustawieniach (FR-008, SC-005).

**Klucze wymagane w etapie 001** (minimalny zestaw; nazwy ostateczne w implementacji):
`app.name`, `home.newGame`, `home.newGameComingSoon`, `home.openSettings`,
`settings.title`, `settings.back`, `settings.language`, `settings.theme`,
`settings.themeDark`, `settings.themeLight` (stan zaznaczenia przekazywany przez
`accessibilityState.selected` i ikonę, bez osobnego klucza).

## 3. ThemeTokens — tokeny wizualne

Moduł `apps/mobile/src/theme/tokens.ts` — jedno źródło (FR-014).

| Grupa | Zawartość | Reguły |
|-------|-----------|--------|
| `colors[themeName]` | `background`, `surface`, `surfaceRaised`, `textPrimary`, `textMuted`, `accentPink`, `accentBlue`, `accentLime`, `onAccent` (tekst na wypełnieniu `accentPink`/`accentBlue`: ciemny `ink` #171423, jasny `#ffffff`), `onAccentLime` (tekst na `accentLime`: `ink` w obu motywach), `controlBorder`, `divider`, `focusRing` | Identyczny zestaw nazw w obu motywach (typ wymusza). Pary tekst/tło ≥ 4.5:1 (w tym `onAccent`/`onAccentLime` na swoich wypełnieniach), kontury kontrolek/ikony ≥ 3:1 względem `background`/`surface`/`surfaceRaised` (test). |
| `typography` | `fontFamily` (Nunito: regular/bold/black), skala `display`, `title`, `body`, `label` (rozmiar, wysokość linii, grubość) | Rozmiary bazowe; skalowanie systemowe włączone (FR-020). |
| `radii` | `control` (14), `card` (16), `sheet` (24), `pill` (999) | Z prototypu. |
| `spacing` | skala 4-punktowa (`xs`…`xl`) | — |
| `minimumTouchTarget` | `48` | Używane przez wszystkie kontrolki (FR-019). |

`ThemeName = 'dark' | 'light'`; aktywny motyw pochodzi z `AppPreferences.themeName`.
Wartości kolorów: [research.md R7](./research.md#r7-motyw-i-tokeny-wizualne-fr-013-fr-014-fr-021).

## Relacje

```text
AppPreferences.languageCode ──(0..1)──> LocaleDictionary.languageCode
AppPreferences.themeName    ──(1)────> ThemeTokens.colors[themeName]
LocaleDictionary('en')      ──fallback for──> każdy inny LocaleDictionary
```
