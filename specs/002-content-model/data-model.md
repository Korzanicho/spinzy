# Data Model: Content and localization model (002)

**Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md) |
**Format contract**: [contracts/content-set-format.md](./contracts/content-set-format.md)

Code uses English domain names (principle I). All closed lists and limits below come from a
single source in `packages/content-model/src/vocabulary/` (FR-038); the tables here describe
them, the generated `schema/content-vocabulary.v1.json` is authoritative.

---

## Entity overview

```mermaid
erDiagram
  CONTENT_SET ||--|{ LANGUAGE : declares
  CONTENT_SET ||--o{ PACK : contains
  CONTENT_SET ||--o{ CATEGORY : contains
  CONTENT_SET ||--o{ TASK : contains
  PACK ||--o{ CATEGORY : "groups (category.packId)"
  CATEGORY ||--o{ TASK : "groups (task.categoryId)"
  PACK ||--o{ PACK_LOCALIZATION : "localizations[lang]"
  CATEGORY ||--o{ CATEGORY_LOCALIZATION : "localizations[lang]"
  TASK ||--|{ TASK_LOCALIZATION : "localizations[lang]"
  TASK |o--o| ONGOING_TRAIT : ongoing
  TASK |o--o| SPONSORSHIP : sponsorship
```

## 1. ContentSet (FR-001, FR-002, FR-004)

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `$schema` | string (URI) | no | Editor hint only; ignored by validation. |
| `schemaVersion` | string `major.minor` | yes | Major must equal `SUPPORTED_SCHEMA_VERSION.major` (1); minor ≤ supported minor (0). |
| `languages` | `Language[]` | yes | ≥ 1 entry; codes unique. |
| `packs` | `Pack[]` | yes | May be empty (draft). |
| `categories` | `Category[]` | yes | May be empty (draft). |
| `tasks` | `Task[]` | yes | May be empty (draft). |
| `extensions` | `Extensions` | no | The only place where unknown keys are accepted. |

Unknown keys anywhere except inside `extensions` → `structure.unknown-field` (FR-004).

## 2. Language (FR-024)

| Field | Type | Rules |
|-------|------|-------|
| `code` | string | BCP 47 primary language subtag, `^[a-z]{2,3}$` (`pl`, `en`, `de`). |
| `nativeName` | string | Non-blank, ≤ 32 visible characters (`Polski`, `English`, `Deutsch`). |

Localization maps (`localizations`) are keyed by these codes; any other key →
`reference.undeclared-language`.

## 3. Common element fields — Pack, Category, Task (FR-005, FR-006, FR-029, FR-029a)

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | `^[a-z0-9]+(?:-[a-z0-9]+)*$`, 3–64 chars (pattern and length enforced by the schema → `structure.invalid-value`); unique per element type in the set (`identifier.duplicate`, also against retired elements). Immutable (writer contract). |
| `revision` | integer | ≥ 1; writers increment on every change of the element or its localizations. |
| `origin` | `Origin` | See below. |
| `status` | `WorkflowStatus` | `draft` \| `in-review` \| `published` \| `retired`. |
| `extensions` | `Extensions` | Optional. |

**Origin**: `{ kind: 'human' | 'ai' | 'import', source?: string }` — `source` non-blank,
≤ 200 visible characters (agent/model name, import file; `text.blank` / `text.too-long`).

**Extensions**: object whose keys match `^[a-z][a-z0-9]*(?:\.[a-z0-9-]+)+$`
(namespaced, e.g. `spinzy.panel`), values arbitrary JSON.

### Workflow status transitions (writer contract; stored state only)

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> in_review
  in_review --> draft
  in_review --> published
  published --> draft : new revision
  published --> retired
  draft --> retired
  retired --> [*]
```

The model stores only the current status; enforcing transitions is the backend's job
(012/015). The validator checks only: `retired` is terminal for IDs (no reuse), and release
mode rules ([validation-rules.md](./contracts/validation-rules.md#release-mode)).

## 4. Localization provenance (FR-022) — shared by all localizations

`provenance`:

| Field | Type | Rules |
|-------|------|-------|
| `kind` | `'original' \| 'human-translation' \| 'machine-translation'` | — |
| `sourceLanguage` | language code | Required for both translation kinds; must be declared and differ from the localization's own language. Forbidden for `original`. |
| `machineTranslationProvider` | string | Required **only** for `machine-translation` (provider/model name, non-blank, ≤ 100 visible characters; `text.blank` / `text.too-long`). |
| `verification` | `'unverified' \| 'auto-verified' \| 'human-verified'` | — |

## 5. Pack (FR-009, FR-011)

| Field | Type | Rules |
|-------|------|-------|
| common fields | §3 | — |
| `accessPlan` | `'free' \| 'premium' \| 'paid' \| 'sponsored'` | Inherited by categories (no override, FR-007). |
| `availabilityWindow` | `{ startsAt, endsAt }` | Optional; RFC 3339 date-times with offset; `startsAt < endsAt` (`pack.availability-window-order`). |
| `localizations` | map lang → `PackLocalization` | ≥ 1 entry. |

**PackLocalization**: `name` (non-blank, ≤ 32), `description` (non-blank, ≤ 160),
`provenance`. Both texts checked against the forbidden public-layer words of that language
(`public-layer.forbidden-word`).

## 6. Category (FR-007, FR-010, FR-011)

| Field | Type | Rules |
|-------|------|-------|
| common fields | §3 | — |
| `packId` | pack ID | Must exist (`reference.missing-pack`). |
| `icon` | `'sparkles' \| 'smile' \| 'flame' \| 'heart' \| 'camera' \| 'party'` | Closed list from prototype. |
| `accent` | `'pink' \| 'blue' \| 'lime'` | Closed list from prototype. |
| `displayOrder` | integer ≥ 0 | Sort key within the pack; ties broken by `id`. |
| `isAdultOnly` | boolean | 18+ category → all its tasks are effectively 18+. |
| `localizations` | map lang → `CategoryLocalization` | ≥ 1 entry. |

**CategoryLocalization**: `name` (non-blank, ≤ 24), `description` (non-blank, ≤ 60),
`provenance`; forbidden public-layer words checked.

## 7. Task (FR-012 – FR-023, FR-025 – FR-028)

| Field | Type | Rules |
|-------|------|-------|
| common fields | §3 | — |
| `categoryId` | category ID | Must exist (`reference.missing-category`). |
| `audience` | `'single' \| 'everyone'` | FR-012. |
| `intensity` | `'mild' \| 'standard' \| 'daring'` | FR-017. |
| `isAdultOnly` | boolean | Effective 18+ = `isAdultOnly \|\| category.isAdultOnly`. |
| `referencesDrinking` | boolean | FR-018. |
| `minimumPlayers` | integer ≥ 2 | Optional; must be ≥ derived minimum (`task.minimum-players-below-derived`). |
| `sourceLanguage` | language code | Required, no default. Declared; task must have a localization in it (`task.source-localization-missing`). |
| `ongoing` | `OngoingTrait` | Optional; presence = ongoing task. Any audience (clarification). |
| `sponsorship` | `{ sponsorName }` | Optional; presence = sponsored. `sponsorName` non-blank ≤ 40. |
| `localizations` | map lang → `TaskLocalization` | ≥ 1 entry (FR-020). |

**OngoingTrait** (FR-015) — `endCondition` is a tagged union:
- `{ kind: 'spin-count', minSpins, maxSpins }` — integers 1–50, `minSpins ≤ maxSpins`
  (`ongoing.spin-range-order`); fixed value when equal.
- `{ kind: 'duration', minutes }` — integer 1–120.

**TaskLocalization**:

| Field | Type | Rules |
|-------|------|-------|
| `title` | string | Non-blank, ≤ 40, **no tags** (`tag.not-allowed-in-field`). |
| `body` | template | Non-blank, ≤ 280. |
| `alternativeBody` | template | Optional; only if `referencesDrinking` (`alternative.without-drinking-flag`); ≤ 280; same tag set as `body` (`alternative.tag-mismatch`). |
| `endText` | template | Required iff task is ongoing (`ongoing.end-text-missing` / `ongoing.end-text-unexpected`); ≤ 160; no `{timer}` (`tag.not-allowed-in-field`). |
| `provenance` | §4 | — |

### Derived values (library, never stored)

`describeTask(task, category, pack)` returns (the caller passes the task's own category and that category's pack):

| Value | Derivation |
|-------|------------|
| `isTimed`, `timerSeconds` | From the single `{timer:N}` tag in `body` of any localization (identical across languages by rule). |
| `isOngoing`, `isSponsored` | Presence of `ongoing` / `sponsorship`. |
| `isEffectivelyAdultOnly` | `task.isAdultOnly \|\| category.isAdultOnly`. |
| `minimumPlayers` | `max(GAME_MINIMUM_PLAYERS = 2, distinct person tags (designatesPlayer) across body/alternativeBody/endText of one localization — maximum over localizations, task.minimumPlayers ?? 0)` (changed by 003, research R4). |
| `availableLanguages` | Languages where task, its category **and** its pack all have localizations (FR-023). |

Task kinds from §2.2 map as: single = `audience: single`; everyone = `audience: everyone`;
timer = `{timer:N}` present; ongoing = `ongoing` present (either audience); sponsored =
`sponsorship` present. Combinations are allowed except ongoing + timer
(`timer.in-ongoing-task`).

## 8. Template tag (FR-025 – FR-028)

Catalog entries (data in `tagCatalog.ts`, see [research R6](./research.md#r6-tag-catalog-semantics)):

| Field | Meaning |
|-------|---------|
| `name` | Identifier used in every language (`gracz`, `timer`, …). |
| `parameter` | `null` or `{ kind: 'integer', minimum, maximum, unit }` (only `timer`: 5–300 s). |
| `designatesPlayer` | True when the tag names one player (`gracz`, `losowy_gracz`, `losowy_gracz_2`, `nastepny_gracz`); replaced `requiredPlayers` in 003 (research R4). |
| `allowedAudiences` | Subset of `single`, `everyone`. |
| `requiresSponsorship` / `forbiddenInOngoing` | Context constraints. |
| `allowedFields` | Subset of `body`, `alternativeBody`, `endText`. |
| `placement` | Closed list: `base-form` (inserted name or group, only where the base/nominative form is grammatical), `agreement-neutral-number` (inserted number, only where no neighbouring word agrees with it), `standalone` (separate text element, never part of a sentence). Guide-only rule (FR-028); not checked by the validator. |
| `description` | `{ en, pl }` for the guide and the vocabulary file. |

No inflection/gender tags exist in v1 (FR-028); adding them requires schema v2. Correct
inflection (constitution V) is achieved by `placement`: every tag is used only where its
inserted text needs no inflection or agreement in any language.

## 9. Validation report (FR-031 – FR-033)

Full contract: [contracts/validator-interfaces.md](./contracts/validator-interfaces.md).

**ValidationIssue**: `severity` (`error` \| `warning`), `ruleCode`, `elementType`
(`contentSet` \| `language` \| `pack` \| `category` \| `task`), `elementId?`, `language?`,
`fieldPath` (JSON Pointer), `message`, `expected?`, `actual?`, `textPosition?`
(visible-character offset for tag syntax).

**LanguageCompleteness** (per declared language, retired elements excluded):

| Field | Meaning |
|-------|---------|
| `language`, `nativeName` | The declared `Language.code` and its `nativeName`, in declaration order. |
| `packs`, `categories`, `tasks` | Each `{ total, localized, verified, localizedPercent, verifiedPercent }`; `verified` = `auto-verified` or `human-verified`. |
| `tasks.available` | Tasks only (not packs or categories): tasks available in the language after inheritance (FR-023). |

## 10. Validation rules ↔ requirements

Rule catalog with codes, severity and examples:
[contracts/validation-rules.md](./contracts/validation-rules.md).
