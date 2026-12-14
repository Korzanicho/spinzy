# Contract: Validation rule catalog (schema v1.0)

Every rule has a stable `ruleCode` (never renamed; removed codes are never reused), a
severity and **one invalid fixture** `packages/content-model/tests/fixtures/invalid/<ruleCode>.content-set.json`
(FR-036, SC-002). The valid side of each rule is covered by
`examples/sample-content-set.json` plus targeted valid fixtures where the sample cannot
exercise the boundary (SC-008). Each manifest entry names its `validFixture` (the sample or
a file in `tests/fixtures/valid/`) that contains the construct the rule guards (for
`document.*`/`schema.*`/`structure.*` rules: a well-formed document at the supported
version) and must produce **zero** issues with that rule code. A meta-test fails when a
rule code in `src/validation/validationRuleCodes.ts` has no invalid fixture or vice versa,
or when a `validFixture` reports its rule code. Each invalid fixture produces exactly one
issue; rules are defined so that no single construct triggers two rules.

Severity: **E** = error (blocks, exit code 1), **W** = warning (never blocks).
`R` = only in `release` mode.

## Document and version gate (stop after the first hit)

| Rule code | Sev | Triggered when | Expected value in issue | Req |
|-----------|-----|----------------|-------------------------|-----|
| `document.unreadable` | E | CLI read the file but it is not UTF-8 JSON (line/column in message). A missing file is a usage/IO error (exit 2), not this rule. | valid UTF-8 JSON | edge case |
| `document.not-a-content-set` | E | Root is not an object or lacks a string `schemaVersion`. | object with `schemaVersion` | edge case |
| `schema.unsupported-major-version` | E | Major ≠ supported major. | `1.x` | FR-002 |
| `schema.unsupported-minor-version` | E | Same major, minor newer than the validator. | `≤ 1.0` | FR-002 |

## Structure (per element, mapped from Zod issues)

| Rule code | Sev | Triggered when | Req |
|-----------|-----|----------------|-----|
| `structure.unknown-field` | E | Key not defined by the schema outside `extensions`. | FR-004 |
| `structure.missing-field` | E | Required key absent (incl. `sponsorName`, `machineTranslationProvider` for machine translations). | FR-009–FR-022 |
| `structure.invalid-type` | E | Wrong JSON type. | FR-001 |
| `structure.invalid-value` | E | Enum, pattern (IDs, language codes, extension keys), ID length 3–64, integer range (revision, spins 1–50, minutes 1–120, displayOrder, minimumPlayers) or date-time format violated; empty `languages`/`localizations`. | FR-005, FR-010, FR-015, FR-017, FR-024 |

## Identifiers and references

| Rule code | Sev | Triggered when | Req |
|-----------|-----|----------------|-----|
| `identifier.duplicate` | E | Two elements of one type share an ID (message names a retired holder, if any). | FR-005, FR-006 |
| `language.duplicate` | E | A language code is declared twice. | FR-024 |
| `reference.missing-pack` | E | `category.packId` not found. | FR-008 |
| `reference.missing-category` | E | `task.categoryId` not found. | FR-008 |
| `reference.undeclared-language` | E | Localization key, `sourceLanguage` or `provenance.sourceLanguage` not declared. | FR-008, FR-024 |

## Localizations and provenance

| Rule code | Sev | Triggered when | Req |
|-----------|-----|----------------|-----|
| `task.source-localization-missing` | E | Task has no localization in its `sourceLanguage`. | FR-020 |
| `provenance.inconsistent-source-language` | E | `original` declares `sourceLanguage`, or a translation's `sourceLanguage` equals its own language. | FR-022 |
| `availability.missing-parent-localization` | W | Task localized in a language its category or pack is not (task unavailable there). | FR-023 |

## Texts

| Rule code | Sev | Triggered when | Req |
|-----------|-----|----------------|-----|
| `text.blank` | E | Name, description, title, body, alternative body, end text, sponsor name, native name, `origin.source` or `machineTranslationProvider` empty/whitespace. | edge case |
| `text.too-long` | E | Visible-character length > limit (`expected` = limit, `actual` = length); applies to every limited text incl. `origin.source` and `machineTranslationProvider`. | FR-021 |
| `public-layer.forbidden-word` | E | Pack/category name or description contains a whole word from that language's forbidden list. | FR-011 |
| `public-layer.word-list-missing` | W | A declared language has no entry in `data/public-layer-forbidden-words.json` (adding one is a data-only change). | FR-011, FR-024 |

## Tags

| Rule code | Sev | Triggered when | Req |
|-----------|-----|----------------|-----|
| `tag.syntax` | E | Unclosed/stray brace, empty tag, malformed name or parameter (`textPosition` set). | FR-027 |
| `tag.unknown` | E | Tag name not in the catalog (`expected` = list of allowed tags). | FR-027 |
| `tag.not-allowed-for-audience` | E | E.g. `{gracz}` in an `everyone` task (incl. its end text). | FR-027 |
| `tag.not-allowed-in-field` | E | Any tag in `title`; `{timer}` in `endText`. | FR-021, FR-027 |
| `tag.sponsor-outside-sponsored-task` | E | `{sponsor}` in a task without `sponsorship`. | FR-016 |
| `tag.localization-mismatch` | E | Set of tags (with parameters) in `body` or in `endText` differs between localizations of one task. | FR-014, FR-026 |
| `tag.second-random-player-without-first` | E | A localization uses `{losowy_gracz_2}` in `body`, `alternativeBody` or `endText` but `{losowy_gracz}` in none of them; reported at the first `{losowy_gracz_2}` (`expected` = `losowy_gracz`). Added by 003 (research R4). | 003 FR-012 |

## Timer

| Rule code | Sev | Triggered when | Req |
|-----------|-----|----------------|-----|
| `timer.multiple` | E | More than one `{timer:N}` in one text. | FR-014 |
| `timer.out-of-range` | E | N outside 5–300. | FR-014 |
| `timer.in-ongoing-task` | E | `{timer:N}` in `body` or `alternativeBody` of an ongoing task (`{timer}` in `endText` is reported only as `tag.not-allowed-in-field`). | FR-013 |

## Ongoing tasks

| Rule code | Sev | Triggered when | Req |
|-----------|-----|----------------|-----|
| `ongoing.spin-range-order` | E | `minSpins > maxSpins`. | FR-015 |
| `ongoing.end-text-missing` | E | Ongoing task localization lacks `endText`. | FR-015 |
| `ongoing.end-text-unexpected` | E | `endText` on a non-ongoing task. | FR-015 |

## Alternative penalties

| Rule code | Sev | Triggered when | Req |
|-----------|-----|----------------|-----|
| `alternative.without-drinking-flag` | E | `alternativeBody` while `referencesDrinking` is `false`. | FR-018 |
| `alternative.tag-mismatch` | E | `alternativeBody` tag set ≠ `body` tag set of the same localization. | FR-018 |

## Players, packs, structure of the catalog

| Rule code | Sev | Triggered when | Req |
|-----------|-----|----------------|-----|
| `task.minimum-players-below-derived` | E | Explicit `minimumPlayers` < derived minimum (`expected` = derived). Derived minimum (since 003, research R4) = max(2, max over localizations of the number of distinct person tags — `{gracz}`, `{losowy_gracz}`, `{losowy_gracz_2}`, `{nastepny_gracz}` — across `body`, `alternativeBody` and `endText`). | FR-019 |
| `pack.availability-window-order` | E | `startsAt ≥ endsAt`. | FR-009 |
| `pack.without-categories` | W | Non-retired pack with no non-retired category. | edge case |
| `category.without-tasks` | W | Non-retired category with no non-retired task. | edge case |
| `category.no-published-tasks` | W | Published category that has at least one non-retired task but none of them published. (A published category whose only tasks are retired is reported only as `category.without-tasks`.) | edge case |

## Release mode

| Rule code | Sev | Triggered when | Req |
|-----------|-----|----------------|-----|
| `release.published-references-unpublished` | E (R) | Published task → non-published category, or published category → non-published pack. | FR-030 |

## Message style (SC-003)

Messages are one English sentence stating **what**, **where** and **how to fix**, e.g.

```text
task "compliment-marathon" [en] /tasks/3/localizations/en/body: timer duration differs
from the "pl" localization (expected {timer:30}, found {timer:45}).
```
