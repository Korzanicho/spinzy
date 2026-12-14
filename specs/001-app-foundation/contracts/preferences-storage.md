# Contract: Preferences storage

Moduł: `apps/mobile/src/preferences/` | Model: [data-model.md §1](../data-model.md#1-apppreferences--preferencje-aplikacji)

## Format zapisu (wersja 1)

Klucz MMKV (instancja domyślna, web: `localStorage`): `spinzy.preferences`

```json
{ "schemaVersion": 1, "languageCode": "pl", "themeName": "light" }
```

`languageCode` może być `null` (podążaj za urządzeniem).

## Interfejs modułu (publiczny dla reszty aplikacji)

| Operacja | Zachowanie |
|----------|------------|
| `readPreferences(supportedLanguageCodes: readonly string[]): AppPreferences` | Synchroniczny. Nigdy nie rzuca. Kody języków przekazywane z rejestru słowników (`supportedLanguageCodes`), aby moduł nie zależał od rejestru. Brak/uszkodzony zapis → wartości domyślne per pole (FR-017). |
| `writePreferences(preferences): void` | Zapis całego obiektu. Błąd zapisu łapany i logowany w dev; nie przerywa działania (edge case: brak miejsca). |
| `clearAllUserData(): void` | Usuwa wszystkie klucze aplikacji z lokalnego magazynu (FR-018; UI w etapie 007). |

Hook UI: `usePreferences()` → `{ preferences, activeLanguageCode, setLanguage(code), setTheme(name) }`;
`setLanguage`/`setTheme` aktualizują stan w pamięci natychmiast (SC-003) i zapisują.

## Gwarancje

- Odczyt przed pierwszym renderem (synchroniczny) → brak mignięcia motywu (FR-015).
- Żadne dane nie opuszczają urządzenia (FR-029).
- Przyszłe dane (np. ostatnia ekipa, etap 004) dostają własne klucze z prefiksem `spinzy.`
  — `clearAllUserData` usuwa je wszystkie.

## Testy kontraktowe (Jest, magazyn w pamięci)

Wywołania `readPreferences(['en', 'pl'])`.


- brak zapisu → `{schemaVersion:1, languageCode:null, themeName:'dark'}`
- `"not json"`, `[]`, `{"schemaVersion":2}` → domyślne
- `{"schemaVersion":1,"languageCode":"xx","themeName":"light"}` → `languageCode:null`, `themeName:'light'`
- zapis + odczyt zwraca ten sam obiekt; `clearAllUserData` → domyślne
- wyjątek magazynu przy zapisie → brak wyjątku na zewnątrz, stan w pamięci zaktualizowany
