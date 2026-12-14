# Data model: Template engine

**Feature**: `003-template-engine` | **Spec**: [spec.md](./spec.md) |
**Research**: [research.md](./research.md)

Code names are English (principle I); the spec's Polish names are given in brackets. All
types are immutable (`readonly`) plain data; nothing is persisted (FR-018, FR-019).

## Shared with `@spinzy/content-model` (`/template-tags` subpath)

### TemplateTagDefinition (catalog entry) — changed

| Field | Change | Notes |
|-------|--------|-------|
| `requiredPlayers: number` | **removed** | replaced by counting (R4) |
| `designatesPlayer: boolean` | **added** | `true` for `gracz`, `losowy_gracz`, `losowy_gracz_2`, `nastepny_gracz` |
| other fields | unchanged | `name`, `parameter`, `allowedAudiences`, `requiresSponsorship`, `forbiddenInOngoing`, `allowedFields`, `maxOccurrencesPerText`, `placement`, guide texts |

### ParsedTemplateTag — extended

| Field | Type | Notes |
|-------|------|-------|
| `name` | `string` | unchanged |
| `parameter?` | `number` | unchanged |
| `textPosition` | `number` | index in visible characters (002 R8), unchanged |
| `sourceRange` | `{ start: number; end: number }` | **new**; UTF-16 offsets of `{…}` in the NFC-normalized text (R2) |

### TemplateTagParseResult — extended

| Field | Type | Notes |
|-------|------|-------|
| `tags`, `issues` | unchanged | |
| `normalizedText` | `string` | **new**; the NFC-normalized input text that every `sourceRange` refers to |

### TemplateContext — new

Context needed to judge a single template text without game data.

| Field | Type | Rule |
|-------|------|------|
| `audience` | `'single' \| 'everyone'` | from task |
| `field` | `'body' \| 'alternativeBody' \| 'endText'` | which text is checked |
| `isSponsored` | `boolean` | task has `sponsorship` |
| `isOngoing` | `boolean` | task has `ongoing` |

### TemplateTagIssue [Problem szablonu] — new

| Field | Type | Notes |
|-------|------|-------|
| `code` | `TemplateIssueCode` | closed list, see contract |
| `textPosition?` | `number` | visible-character index; absent for whole-template issues |
| `tagName?` | `string` | |
| `expected?` | `string \| number \| readonly string[]` | e.g. allowed tags, allowed audiences, range |
| `actual?` | `string \| number` | |
| `message` | `string` | English, actionable; no JSON-path prefix (the validator adds it) |

Functions:

- `findTemplateTagIssues(text, context)` — per-text rules only (`tag.syntax`, `tag.unknown`,
  `tag.not-allowed-for-audience`, `tag.not-allowed-in-field`,
  `tag.sponsor-outside-sponsored-task`, `timer.*`).
- `findSecondRandomPlayerIssue(texts)` — the cross-text rule
  `tag.second-random-player-without-first` over the texts of one localization (body,
  alternativeBody, endText in that order); reports at the first `{losowy_gracz_2}` when no
  text contains `{losowy_gracz}`, else `undefined`. Returns `{ textIndex, issue }` so
  callers can attach the field path of that text.
- `countDistinctPlayerTags(texts)`, `deriveMinimumPlayers(task)` (new rule, R4).

## Engine (`@spinzy/template-engine`)

### Player

| Field | Type | Validation |
|-------|------|-----------|
| `id` | `string` | unique within `players` (else `game.invalid-context`) |
| `name` | `string` | inserted literally; not validated here (stage 004) |

### GameContext [Kontekst gry]

| Field | Type | Validation |
|-------|------|-----------|
| `players` | `readonly Player[]` | game order; length ≥ 1; length is the player count |
| `drawnPlayerId?` | `string` | single tasks; must be in `players` when needed (R10) |
| `currentTurnPlayerId?` | `string` | everyone tasks; must be in `players` when needed |
| `roundNumber` | `number` | integer ≥ 1 |

### TaskTemplate [Szablon]

| Field | Type | Notes |
|-------|------|-------|
| `text` | `string` | template text |
| `languageCode` | `string` | language of `text`; `LANGUAGE_CODE_PATTERN`; must equal `ResolutionRequest.languageData.languageCode` when language data is needed (else `language.tag-data-missing`) |
| `context` | `TemplateContext` | see above |
| `sponsorName?` | `string` | required when the text uses `{sponsor}` (else `tag.value-missing`) |

### TagLanguageData [Dane języka dla tagów]

| Field | Type | Validation |
|-------|------|-----------|
| `languageCode` | `string` | `LANGUAGE_CODE_PATTERN` from 002 |
| `everyoneWord` | `string` | non-blank; base form, lower-case mid-sentence form |
| `timerLabel` | `string` | contains `{seconds}` exactly once |

Source: `packages/template-engine/data/tag-language-data.json`
(`{ "<code>": { "everyoneWord": "…", "timerLabel": "…" } }`), loaded by
`findTagLanguageData(code)`; a data test validates every entry. Letter case is derived (R6).

### PersonBinding [Przypisanie osób]

`Readonly<Partial<Record<PlayerTagName, string>>>` — player-designating tag name → player id.
Invariant: all ids distinct. Produced by every successful resolution (merged with the input
binding) and passed back for `endText` / `alternativeBody` of the same task.

### ResolutionRequest

| Field | Type | Notes |
|-------|------|-------|
| `template` | `TaskTemplate` | |
| `languageData?` | `TagLanguageData` | needed only for `{wszyscy}` / `{timer:N}`; absent or with a `languageCode` other than `TaskTemplate.languageCode` → `language.tag-data-missing` (no cross-language fallback) |
| `game` | `GameContext` | |
| `randomSource` | `RandomSource` | `() => number` in `[0, 1)`; a value outside the range or `NaN` throws `RangeError` (programming error, not an issue) |
| `personBinding?` | `PersonBinding` | from an earlier resolution of the same task |

### TemplateResolution [Wynik rozwiązania]

```text
Resolved     { kind: 'resolved', text, personBinding, timerSeconds? }
Unresolvable { kind: 'unresolvable', issues: TemplateTagIssue[] (≥ 1) }
```

`timerSeconds` is present iff the template contains `{timer:N}`.

### Playability

```text
Playable     { kind: 'playable', minimumPlayers }
NotPlayable  { kind: 'not-playable', minimumPlayers, issues }   // game.not-enough-players
```

## Resolution flow (no persistent state)

```mermaid
flowchart TD
  A[ResolutionRequest] --> B[parse + findTemplateTagIssues + findSecondRandomPlayerIssue unless binding has losowy_gracz]
  B -->|issues| X[Unresolvable]
  B --> C[check game context, binding, language data, sponsor]
  C -->|issues| X
  C --> D[bind gracz / nastepny_gracz from binding or anchor]
  D --> E[draw losowy_gracz, losowy_gracz_2 from unbound players]
  E --> F[render left-to-right: literals + values, {wszyscy} casing]
  F --> R[Resolved text + merged binding + timerSeconds]
```

Steps B and C each collect all of their issues before returning (FR-013–FR-015). Context
issues (C) are checked only when the template has no issues (B), because a broken template
cannot be judged against game data.
