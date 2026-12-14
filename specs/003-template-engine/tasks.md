---

description: "Task list for the template engine and tag validation (stage 003)"
---

# Tasks: Template engine and tag validation

**Input**: Design documents from `/specs/003-template-engine/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: REQUIRED. FR-020, SC-001 and constitution principle III (Test-First) demand a
failing test before each behaviour, and a 100 % line/branch/function coverage gate for
`packages/template-engine/src/**`. Within every phase, test tasks come first and must fail
before the implementation tasks start.

**Organization**: Tasks are grouped by user story so each story can be implemented and
tested on its own.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: User story the task belongs to (US1–US5)
- Paths are relative to the repository root

## Path Conventions

- New engine package: `packages/template-engine/` (`src/`, `tests/`, `data/`)
- Shared tag module (002 package, modified): `packages/content-model/src/templateTags/`
- App smoke test: `apps/mobile/__tests__/`
- Types and constraints: `specs/003-template-engine/data-model.md` (cited as `data-model.md` `Entity.field`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the engine package and wire it into the monorepo quality gates.

- [X] T001 Create `packages/template-engine/package.json`: name `@spinzy/template-engine`, `"private": true`, `"type": "module"`, `"exports": { ".": "./src/index.ts" }`, dependency `"@spinzy/content-model": "*"`, scripts `test` = `node --test --experimental-test-coverage --test-coverage-include="src/**" --test-coverage-branches=100 --test-coverage-lines=100 --test-coverage-functions=100 "tests/**/*.test.ts"` and `typecheck` = `tsc --noEmit` (research R11)
- [X] T002 [P] Create `packages/template-engine/tsconfig.json` mirroring `packages/content-model/tsconfig.json` (strict, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `resolveJsonModule`, `noUncheckedIndexedAccess`), including `src`, `tests`, `data`
- [X] T003 [P] Add `packages/template-engine/src` to the `path` list in `.jscpd.json`
- [X] T004 [P] Extend `OFFLINE_SOURCE_FILES` in `eslint.config.mjs` with `packages/template-engine/src/**/*.ts` and add a config block enabling `no-console: 'error'` for `packages/template-engine/src/**/*.ts` (research R12, FR-019)
- [X] T005 Run `npm install` to link the new workspace and update `package-lock.json`; create placeholder `packages/template-engine/src/index.ts` (empty export) so `npm run typecheck` passes

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The single source of tag rules (FR-016) in `@spinzy/content-model/template-tags`,
the new minimum-players rule (FR-012), and the engine's shared types and randomness. Every
user story depends on this phase.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Tests for the shared tag module (write first, must fail)

- [X] T006 [P] Update `packages/content-model/tests/vocabulary.test.ts`: assert every catalog entry has `designatesPlayer` (`true` exactly for `gracz`, `losowy_gracz`, `losowy_gracz_2`, `nastepny_gracz`) and no entry has `requiredPlayers` (`data-model.md` `TemplateTagDefinition.designatesPlayer`)
- [X] T007 [P] Extend `packages/content-model/tests/parseTemplateTags.test.ts`: `sourceRange` UTF-16 offsets in the NFC text and `normalizedText` on the result (`data-model.md` `ParsedTemplateTag.sourceRange`), unchanged `textPosition` values for existing cases (`data-model.md` `ParsedTemplateTag.textPosition`), tags after emoji/combining characters, and the accepted change that `{` followed by U+0301 is now `tag.syntax` (research R2)
- [X] T008 [P] Extend `packages/content-model/tests/countVisibleCharacters.test.ts`: with `Intl.Segmenter` temporarily removed, `splitIntoVisibleCharacters` falls back to code points instead of throwing
- [X] T009 [P] Create `packages/content-model/tests/findTemplateTagIssues.test.ts`: one case per shared code in `contracts/template-engine-api.md` (`tag.syntax`, `tag.unknown`, `tag.not-allowed-for-audience`, `tag.not-allowed-in-field`, `tag.sponsor-outside-sponsored-task`, `timer.out-of-range`, `timer.multiple`, `timer.in-ongoing-task`), driven by `data-model.md` `TemplateContext.audience`, `TemplateContext.field`, `TemplateContext.isSponsored`, `TemplateContext.isOngoing`; asserts `data-model.md` `TemplateTagIssue.code`, `TemplateTagIssue.textPosition`, `TemplateTagIssue.tagName`, `TemplateTagIssue.expected`, `TemplateTagIssue.actual` and that `TemplateTagIssue.message` is English without a JSON-path prefix; all issues of one text are returned together; `findTemplateTagIssues` never reports `tag.second-random-player-without-first`. In the same file, cases for `findSecondRandomPlayerIssue(texts)`: issue at the first `{losowy_gracz_2}` (with its text index) when no text has `{losowy_gracz}`; `undefined` when `{losowy_gracz}` is in any text (e.g. body) and `{losowy_gracz_2}` only in end text
- [X] T010 [P] Create `packages/content-model/tests/deriveMinimumPlayers.test.ts`: `max(GAME_MINIMUM_PLAYERS, distinct player tags in body ∪ alternativeBody ∪ endText)` per localization, maximum over localizations; `{gracz}` + `{nastepny_gracz}` → 2; `{gracz}` + `{nastepny_gracz}` + `{losowy_gracz}` → 3; repeated tag counted once; `countDistinctPlayerTags(texts)` cases (contracts/content-model-changes.md)
- [X] T011 [P] Add fixture `packages/content-model/tests/fixtures/invalid/tag.second-random-player-without-first.content-set.json` (one localization uses `{losowy_gracz_2}` but no text uses `{losowy_gracz}`) and its entry in `packages/content-model/tests/fixtures/invalid/manifest.json` (error, authoring mode, field path of the first `{losowy_gracz_2}` text); add a valid case to `packages/content-model/tests/fixtures/valid/tag-boundaries.content-set.json` where `{losowy_gracz_2}` appears only in `endText` and `{losowy_gracz}` in `body`
- [X] T012 [P] Create `packages/content-model/tests/templateTagsSubpath.test.ts`: importing `@spinzy/content-model/template-tags` exposes every name listed in contracts/content-model-changes.md, and its static module graph (walk `import` statements from `src/templateTags/index.ts`) never reaches `zod`

### Implementation of the shared tag module

- [X] T013 Replace `requiredPlayers` with `designatesPlayer` in `packages/content-model/src/vocabulary/tagCatalog.ts` (`data-model.md` `TemplateTagDefinition.designatesPlayer`) and update every reader (`packages/content-model/scripts/renderGuideSections.ts`)
- [X] T014 Rewrite `packages/content-model/src/templateTags/parseTemplateTags.ts` to scan the NFC-normalized text by code point, add `sourceRange` to each tag (`data-model.md` `ParsedTemplateTag.sourceRange`) and `normalizedText` to the result (`data-model.md` `TemplateTagParseResult.normalizedText`), keep `textPosition` in visible characters (`data-model.md` `ParsedTemplateTag.textPosition`); the parser must not import zod
- [X] T015 [P] Add the code-point fallback when `Intl.Segmenter` is absent to `packages/content-model/src/validation/countVisibleCharacters.ts` (research R2)
- [X] T016 Create `packages/content-model/src/templateTags/findTemplateTagIssues.ts`: export types `TemplateContext` (`data-model.md` `TemplateContext.audience`, `TemplateContext.field`, `TemplateContext.isSponsored`, `TemplateContext.isOngoing`), `TemplateTagIssue` (`data-model.md` `TemplateTagIssue.code`, `.textPosition`, `.tagName`, `.expected`, `.actual`, `.message`), `TemplateIssueCode` (shared codes) and `findTemplateTagIssues(text, context)`, moving the per-text checks out of `packages/content-model/src/validation/rules/tagRules.ts` with identical messages and positions (per-text rules only). Create `packages/content-model/src/templateTags/findSecondRandomPlayerIssue.ts` exporting `findSecondRandomPlayerIssue(texts)` that reports `tag.second-random-player-without-first` at the first `{losowy_gracz_2}` (with the index of that text) when no text in `texts` contains `{losowy_gracz}` (`tagName` = `losowy_gracz`), else `undefined`
- [X] T017 [P] Create `packages/content-model/src/templateTags/countDistinctPlayerTags.ts`: number of distinct tags with `designatesPlayer` across the given texts (`data-model.md` `TemplateTagDefinition.designatesPlayer`)
- [X] T018 Reimplement `packages/content-model/src/templateTags/deriveMinimumPlayers.ts` as `max(GAME_MINIMUM_PLAYERS, max over localizations of countDistinctPlayerTags(body, alternativeBody, endText))` (research R4)
- [X] T019 Add `tag.second-random-player-without-first` to `packages/content-model/src/validation/validationRuleCodes.ts` (error, authoring + release)
- [X] T020 Turn `packages/content-model/src/validation/rules/tagRules.ts` into an adapter over `findTemplateTagIssues` (adds JSON path and language; existing issue output unchanged) and add the per-localization check using `findSecondRandomPlayerIssue` over body ∪ alternativeBody ∪ endText (one issue per localization)
- [X] T021 Create zod-free entry `packages/content-model/src/templateTags/index.ts` re-exporting the names listed in contracts/content-model-changes.md; add `"./template-tags": "./src/templateTags/index.ts"` to `exports` in `packages/content-model/package.json`; re-export the new names from `packages/content-model/src/index.ts`
- [X] T022 Run `npm run generate --workspace @spinzy/content-model` to regenerate `packages/content-model/schema/content-vocabulary.v1.json`, `packages/content-model/docs/authoring-guide.en.md` and `packages/content-model/docs/authoring-guide.pl.md` (catalog column `designatesPlayer`, new rule)
- [X] T023 Set `minimumPlayers` of `question-triangle` to `4` in `packages/content-model/examples/sample-content-set.json`
- [X] T024 [P] Add the "pre-release corrections to 1.0" note (designatesPlayer, new minimum rule, new rule code; reason from research R4) to `packages/content-model/docs/schema-versioning.md`
- [X] T025 [P] Add `tag.second-random-player-without-first` and the new minimum-players rule to `specs/002-content-model/contracts/validation-rules.md`
- [X] T026 Update remaining 002 tests that assert `requiredPlayers` or the old minimum (e.g. `packages/content-model/tests/validateContentSet.test.ts`, `packages/content-model/tests/ruleCoverage.test.ts`) and run `npm test --workspace @spinzy/content-model` plus `npm run content:validate -- packages/content-model/examples/sample-content-set.json` until green

### Engine foundations

- [X] T027 [P] Create `packages/template-engine/tests/createSeededRandomSource.test.ts`: same seed → same sequence, different seeds differ, every value is in `[0, 1)` over 100 000 draws (`data-model.md` `ResolutionRequest.randomSource`)
- [X] T028 [P] Create `packages/template-engine/src/randomness/createSeededRandomSource.ts` (mulberry32, 32-bit state; research R5) exporting `RandomSource = () => number` (values in `[0, 1)`, `data-model.md` `ResolutionRequest.randomSource`) and `createSeededRandomSource(seed)`
- [X] T029 [P] Create `packages/template-engine/src/resolution/templateResolutionTypes.ts` with readonly types `Player` (`data-model.md` `Player.id`, `Player.name`), `GameContext` (`data-model.md` `GameContext.players`, `GameContext.drawnPlayerId`, `GameContext.currentTurnPlayerId`, `GameContext.roundNumber`), `TaskTemplate` (`data-model.md` `TaskTemplate.text`, `TaskTemplate.languageCode`, `TaskTemplate.context`, `TaskTemplate.sponsorName`), `TagLanguageData` (`data-model.md` `TagLanguageData.languageCode`, `TagLanguageData.everyoneWord`, `TagLanguageData.timerLabel`), `PlayerTagName`, `PersonBinding` (`data-model.md` `PersonBinding`), `ResolutionRequest` (`data-model.md` `ResolutionRequest.template`, `.languageData`, `.game`, `.randomSource`, `.personBinding`), `TemplateResolution` (`data-model.md` `TemplateResolution` resolved/unresolvable), `Playability` (`data-model.md` `Playability`), and `EngineIssueCode` = shared codes ∪ `game.not-enough-players`, `game.invalid-context`, `tag.value-missing`, `language.tag-data-missing`, `binding.player-not-in-game` (contracts/template-engine-api.md); import shared types from `@spinzy/content-model/template-tags` only
- [X] T030 Export `createSeededRandomSource`, `RandomSource` and the types from T029 in `packages/template-engine/src/index.ts`

**Checkpoint**: content-model tests green with the new rules; the engine package typechecks;
user stories can start.

---

## Phase 3: User Story 1 - Player tags replaced by player names (Priority: P1) 🎯 MVP

**Goal**: `resolveTaskTemplate` turns `{gracz}`, `{nastepny_gracz}`, `{losowy_gracz}`,
`{losowy_gracz_2}` into names of distinct players with fair, injected randomness.

**Independent Test**: `npm test --workspace @spinzy/template-engine` — `resolvePlayerTags.test.ts`
and `randomPlayerDistribution.test.ts` pass for valid game contexts without UI.

### Tests for User Story 1 (write first, must fail)

- [X] T031 [P] [US1] Create `packages/template-engine/tests/resolvePlayerTags.test.ts` covering spec US1 scenarios 1–5 (Ania/Bartek/Celina/Darek), cyclic `{nastepny_gracz}` (Bartek → Celina, Darek → Ania), repeated tag → same person, 2 players with `{gracz}` + `{nastepny_gracz}`, `{losowy_gracz}` excluding `{gracz}` and `{nastepny_gracz}`, everyone task anchoring on `currentTurnPlayerId` (`data-model.md` `GameContext.currentTurnPlayerId`) with random draws from all players minus bound ones, duplicate names with distinct ids (`data-model.md` `Player.id`), names with braces (`{gracz}`, `Ola {VIP}`), emoji, diacritics and RTL inserted literally (`data-model.md` `Player.name`), template without tags returned unchanged, returned `personBinding` with distinct ids (`data-model.md` `PersonBinding`), and `RangeError` when `randomSource` returns `1`, a negative value or `NaN`; test names read as requirements
- [X] T032 [P] [US1] Create `packages/template-engine/tests/randomPlayerDistribution.test.ts`: 100 000 seeded resolutions of a template with the maximal player-tag set for teams of 2–20 players (only those meeting the minimum) — no output contains `{`/`}` from the template or the same player under two tags (SC-002); per-player frequency of `{losowy_gracz}` within ±2 percentage points of uniform (SC-003); at most one `randomSource()` call per unbound random tag in order `losowy_gracz`, `losowy_gracz_2`

### Implementation for User Story 1

- [X] T033 [US1] Create `packages/template-engine/src/resolution/bindPlayers.ts`: anchor = bound `gracz`, else `drawnPlayerId` (single) / `currentTurnPlayerId` (everyone) (`data-model.md` `GameContext.drawnPlayerId`, `GameContext.currentTurnPlayerId`); `nastepny_gracz` = `(anchorIndex + 1) % players.length`; draw `losowy_gracz` then `losowy_gracz_2` as `candidates[Math.floor(random() * candidates.length)]` from players not yet bound, in list order; throw `RangeError` for values outside `[0, 1)` or `NaN` (`data-model.md` `ResolutionRequest.randomSource`); returns the binding (`data-model.md` `PersonBinding`, ids distinct)
- [X] T034 [US1] Create `packages/template-engine/src/resolution/renderTemplateText.ts`: single left-to-right pass over `normalizedText` copying literal slices between `sourceRange`s (`data-model.md` `ParsedTemplateTag.sourceRange`) and appending tag values verbatim (research R9); player tags map through the binding to `Player.name`; unknown value kinds are delegated to a value-lookup map so later stories add tags without changing the pass
- [X] T035 [US1] Create `packages/template-engine/src/resolution/resolveTaskTemplate.ts`: parse with `parseTemplateTags`, return `{ kind: 'unresolvable', issues }` if `findTemplateTagIssues(text, template.context)` or `findSecondRandomPlayerIssue([text])` reports anything, otherwise bind players (T033), render (T034) and return `{ kind: 'resolved', text, personBinding }` (`data-model.md` `TemplateResolution`); never return partial text (FR-014)
- [X] T036 [US1] Export `resolveTaskTemplate` from `packages/template-engine/src/index.ts` and run `npm test --workspace @spinzy/template-engine` until US1 tests pass

**Checkpoint**: Cards with player tags render correctly and fairly — MVP of the engine.

---

## Phase 4: User Story 2 - Everyone, timer, numbers and sponsor (Priority: P1)

**Goal**: `{wszyscy}`, `{timer:N}`, `{liczba_graczy}`, `{numer_rundy}`, `{sponsor}` render from
per-language data and context; the result carries `timerSeconds`.

**Independent Test**: `resolveGroupAndValueTags.test.ts`, `findTagLanguageData.test.ts` and
`thirdLanguageIsDataOnly.test.ts` pass in Polish and English (and a test-only German entry).

### Tests for User Story 2 (write first, must fail)

- [X] T037 [P] [US2] Create `packages/template-engine/tests/resolveGroupAndValueTags.test.ts`: spec US2 scenarios 1–4 in `pl` and `en`; `{wszyscy}` upper-cased at text start (after optional whitespace) and after `.`/`!`/`?` + whitespace, including when the preceding text came from another tag (`{gracz}. {wszyscy}`, sponsor name ending with `!`), and unchanged after `:`, `…` without space, or a newline without `.`/`!`/`?` (FR-006, research R7); `{timer:30}` → `"30 s"` and `timerSeconds: 30`, `timerSeconds` absent without a timer tag (`data-model.md` `TemplateResolution`); `{liczba_graczy}` = `players.length` and `{numer_rundy}` = `roundNumber` as plain digits (`data-model.md` `GameContext.players`, `GameContext.roundNumber`); `{sponsor}` = `sponsorName` inserted literally (`data-model.md` `TaskTemplate.sponsorName`)
- [X] T038 [P] [US2] Create `packages/template-engine/tests/findTagLanguageData.test.ts`: every entry in `data/tag-language-data.json` has a key matching `LANGUAGE_CODE_PATTERN` (`data-model.md` `TagLanguageData.languageCode`), a non-blank `everyoneWord` (`data-model.md` `TagLanguageData.everyoneWord`) and a `timerLabel` containing `{seconds}` exactly once (`data-model.md` `TagLanguageData.timerLabel`); `findTagLanguageData('pl'|'en')` returns data, unknown code returns `undefined`
- [X] T039 [P] [US2] Create `packages/template-engine/tests/thirdLanguageIsDataOnly.test.ts`: a test-only `de` `TagLanguageData` (built from a copy of the JSON plus a `de` entry) resolves `{wszyscy}` and `{timer:N}` in German with no engine change (SC-006, spec US2 scenario 5); a test-only caseless language (e.g. `ja`, `everyoneWord: "みんな"`) at sentence start inserts the word unchanged (FR-006 „jeśli język rozróżnia wielkość liter”, research R6)

### Implementation for User Story 2

- [X] T040 [P] [US2] Create `packages/template-engine/data/tag-language-data.json` with `pl` (`everyoneWord: "wszyscy"`, `timerLabel: "{seconds} s"`) and `en` (`everyoneWord: "everyone"`, `timerLabel: "{seconds} s"`) (`data-model.md` `TagLanguageData.everyoneWord`, `TagLanguageData.timerLabel`)
- [X] T041 [P] [US2] Create `packages/template-engine/src/languageData/findTagLanguageData.ts`: generic lookup by code into the JSON, returning `TagLanguageData` with `languageCode` set (`data-model.md` `TagLanguageData.languageCode`); no per-language branches
- [X] T042 [P] [US2] Create `packages/template-engine/src/resolution/sentenceStart.ts`: `isSentenceStart(renderedSoFar)` ⇔ `/^\s*$/u` or `/[.!?]\s+$/u`, and `capitalizeFirstCodePoint(word, languageCode)` using `toLocaleUpperCase(languageCode)` on the first code point only (research R6, R7)
- [X] T043 [US2] Extend `packages/template-engine/src/resolution/renderTemplateText.ts` with values for `wszyscy` (via `sentenceStart.ts` on the already rendered output), `timer` (`timerLabel` with `{seconds}` → N), `liczba_graczy`, `numer_rundy` and `sponsor`, all inserted literally
- [X] T044 [US2] Extend `packages/template-engine/src/resolution/resolveTaskTemplate.ts` to pass `languageData` and `sponsorName` to rendering and to set `timerSeconds` iff the template contains `{timer:N}` (`data-model.md` `ResolutionRequest.languageData`, `TemplateResolution`)
- [X] T045 [US2] Export `findTagLanguageData` and `TagLanguageData` from `packages/template-engine/src/index.ts`; run the engine tests until US2 passes

**Checkpoint**: Every catalog tag renders; US1 tests still pass.

---

## Phase 5: User Story 3 - Safe behaviour for too few players and broken templates (Priority: P1)

**Goal**: Any unrenderable card yields `unresolvable` with closed-list issue codes and no text;
`checkTemplatePlayability` answers without drawing.

**Independent Test**: `unresolvableTemplates.test.ts` and `checkTemplatePlayability.test.ts`
pass; every engine-only code and every spec edge case returns an issue and no `text`.

### Tests for User Story 3 (write first, must fail)

- [X] T046 [P] [US3] Create `packages/template-engine/tests/unresolvableTemplates.test.ts`: spec US3 scenarios 2–4 (`{gracz_x}` → `tag.unknown` with position and allowed tags; `{gracz` and `{timer:abc}` → `tag.syntax` with position; `{sponsor}` without `sponsorName` → `tag.value-missing`); `{gracz}` in everyone task → `tag.not-allowed-for-audience`; stray `{`; timer out of 5–300 and duplicated; `{losowy_gracz_2}` without `{losowy_gracz}` → `tag.second-random-player-without-first`; `game.not-enough-players` (2 players with `{gracz}`+`{nastepny_gracz}`+`{losowy_gracz}`, `expected` 3, `actual` 2); `game.invalid-context` for empty `players` (`data-model.md` `GameContext.players`), duplicate `Player.id` (`data-model.md` `Player.id`), missing or unknown `drawnPlayerId` when needed (`data-model.md` `GameContext.drawnPlayerId`), missing or unknown `currentTurnPlayerId` when needed (`data-model.md` `GameContext.currentTurnPlayerId`), `roundNumber` 0, negative or non-integer (`data-model.md` `GameContext.roundNumber`); `language.tag-data-missing` for `{wszyscy}`/`{timer:N}` without `languageData` and when `languageData.languageCode` differs from `TaskTemplate.languageCode` (`data-model.md` `ResolutionRequest.languageData`, `TaskTemplate.languageCode`), never falling back to another language; all template issues returned together, all context issues returned together, and context issues are not reported while template issues exist (contracts/template-engine-api.md „All issues at once”); the result never has `text` and `randomSource` is never called
- [X] T047 [P] [US3] Create `packages/template-engine/tests/checkTemplatePlayability.test.ts`: spec US3 scenarios 1 and 5 — `not-playable` with `minimumPlayers` 3 and `game.not-enough-players` for 2 players; `playable` otherwise; `checkTemplatePlayability({ localizations, playerCount })` with the texts of every localization equals `deriveMinimumPlayers(task)` for every task of `packages/content-model/examples/sample-content-set.json` (`data-model.md` `Playability`); audience has no effect on the minimum

### Implementation for User Story 3

- [X] T048 [US3] Create `packages/template-engine/src/resolution/checkGameContext.ts`: collect all context issues — `game.invalid-context` per `data-model.md` `GameContext.players` (length ≥ 1), `Player.id` (unique), `GameContext.drawnPlayerId` / `GameContext.currentTurnPlayerId` (required only when the template needs the anchor and the binding does not cover it; must exist in players), `GameContext.roundNumber` (integer ≥ 1), with `actual` = offending field; `game.not-enough-players` when `players.length < max(GAME_MINIMUM_PLAYERS, countDistinctPlayerTags([text]))`; `tag.value-missing` for `{sponsor}` without `TaskTemplate.sponsorName` (`data-model.md` `TaskTemplate.sponsorName`); `language.tag-data-missing` for `{wszyscy}`/`{timer:N}` when `ResolutionRequest.languageData` is absent or its `languageCode` differs from `TaskTemplate.languageCode` (`data-model.md` `ResolutionRequest.languageData`, `TaskTemplate.languageCode`); English actionable messages
- [X] T049 [P] [US3] Create `packages/template-engine/src/playability/checkTemplatePlayability.ts`: input `{ localizations, playerCount }` (contracts/template-engine-api.md); `minimumPlayers = max(GAME_MINIMUM_PLAYERS, max over localizations of countDistinctPlayerTags(texts))`; returns `playable` or `not-playable` with a `game.not-enough-players` issue (`data-model.md` `Playability`); no randomness
- [X] T050 [US3] Call `checkGameContext` in `packages/template-engine/src/resolution/resolveTaskTemplate.ts` after the template-issue gate and before any draw, returning all context issues together
- [X] T051 [US3] Export `checkTemplatePlayability` from `packages/template-engine/src/index.ts`; run the engine tests until US3 passes

**Checkpoint**: No card with raw braces or a duplicated person can be produced; P1 stories complete.

---

## Phase 6: User Story 4 - Consistent persons across body, alternative body and end text (Priority: P2)

**Goal**: A `personBinding` from an earlier resolution forces the same persons in
`endText`/`alternativeBody`; only unbound tags are drawn.

**Independent Test**: `personBinding.test.ts` passes: re-resolving with the returned binding
gives the same names regardless of the random source.

### Tests for User Story 4 (write first, must fail)

- [X] T052 [P] [US4] Create `packages/template-engine/tests/personBinding.test.ts`: spec US4 scenarios 1–3 (body `{gracz}`=Ania, `{losowy_gracz}`=Darek → end text gets Ania and Darek with any seed; `alternativeBody` follows the same tag and distinctness rules); bound player removed from `players` → `binding.player-not-in-game` with `tagName` and `actual` = id; binding with duplicate ids → `game.invalid-context` (`data-model.md` `PersonBinding`); unbound tags drawn excluding all bound players; returned binding = input merged with new entries; `{nastepny_gracz}` anchored on bound `gracz`; end text with only `{losowy_gracz_2}` resolves when the binding contains `losowy_gracz`; no `drawnPlayerId` required when the binding covers `gracz`

### Implementation for User Story 4

- [X] T053 [US4] Extend `packages/template-engine/src/resolution/checkGameContext.ts` with binding checks: duplicate ids → `game.invalid-context`, ids missing from players → `binding.player-not-in-game` (`data-model.md` `PersonBinding`, `Player.id`)
- [X] T054 [US4] Extend `packages/template-engine/src/resolution/bindPlayers.ts` to start from the input binding, keep bound tags, exclude bound players from candidates and return the merged binding (research R10)
- [X] T055 [US4] In `packages/template-engine/src/resolution/resolveTaskTemplate.ts`, skip the `findSecondRandomPlayerIssue([text])` check from T035 when `personBinding.losowy_gracz` is present (the body already bound the first random player, research R4); run the engine tests until US4 passes

**Checkpoint**: Ongoing-task end texts and alternative penalties reuse the same persons.

---

## Phase 7: User Story 5 - Card preview and validation for panel and content tools (Priority: P3)

**Goal**: `validateTaskTemplate` returns all template issues without game data, identical to
the 002 validator; the engine runs outside the app with the same results.

**Independent Test**: `validateTaskTemplate.test.ts` and `engineAndValidatorAgree.test.ts`
pass; 0 discrepancies on the sample set (SC-005).

### Tests for User Story 5 (write first, must fail)

- [X] T056 [P] [US5] Create `packages/template-engine/tests/fixtures/broken-templates.json`: broken templates (one or more issues each, covering every shared code) with their `TemplateContext` (`data-model.md` `TemplateContext.audience`, `.field`, `.isSponsored`, `.isOngoing`) and optional `localizationTexts`, used by tests and the SC-007 agent check
- [X] T057 [P] [US5] Create `packages/template-engine/tests/validateTaskTemplate.test.ts`: spec US5 scenario 2 (unknown tag + syntax error returned together, each with `code`, `textPosition`, `message`; `data-model.md` `TemplateTagIssue.code`, `.textPosition`, `.message`); every fixture in `broken-templates.json` yields its expected codes; valid template → `[]`; end text with only `{losowy_gracz_2}` and `localizationTexts` whose body has `{losowy_gracz}` → `[]`, without `localizationTexts` → `tag.second-random-player-without-first`; the rule is reported only on the first text containing `{losowy_gracz_2}`; never emits engine-only codes; spec US5 scenario 1 (preview with sample names returns text and `timerSeconds`) via `resolveTaskTemplate`
- [X] T058 [P] [US5] Create `packages/template-engine/tests/engineAndValidatorAgree.test.ts`: for every task text (body, alternativeBody, endText, every localization) of `packages/content-model/examples/sample-content-set.json`, of `packages/content-model/tests/fixtures/valid/tag-boundaries.content-set.json` and of each invalid tag fixture in `packages/content-model/tests/fixtures/invalid/`, `validateTaskTemplate(text, context, localizationTexts)` codes and positions equal the tag-rule issues of `validateContentSet` for that text; `checkTemplatePlayability({ localizations, playerCount }).minimumPlayers === deriveMinimumPlayers(task)` (SC-005, FR-016)

### Implementation for User Story 5

- [X] T059 [US5] Create `packages/template-engine/src/validation/validateTaskTemplate.ts`: thin wrapper returning `findTemplateTagIssues(text, context)` plus the `findSecondRandomPlayerIssue(localizationTexts ?? [text])` issue when it points at this text (`data-model.md` `TemplateTagIssue`)
- [X] T060 [US5] Export `validateTaskTemplate` and the shared `TemplateContext`/`TemplateTagIssue` types from `packages/template-engine/src/index.ts`; run the engine tests until US5 passes

**Checkpoint**: All user stories work independently; engine and validator agree.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Non-functional criteria, app integration proof, documentation and full gate.

- [X] T061 [P] Create `packages/template-engine/tests/resolvesSampleSetWithinBudget.test.ts`: resolve every task text of the sample set with sample players; total < 1 s and median card < 1 ms on Node (SC-004 proxy, ≥ 10× headroom); the on-device < 10 ms measurement is handed off to stage 005 acceptance (see Notes)
- [X] T062 [P] Create `packages/template-engine/tests/resolvesWithoutIntlSegmenter.test.ts`: spawn a child `node` process that deletes `Intl.Segmenter` and resolves templates with emoji/combining characters; output equals the in-process result (research R2)
- [X] T063 [P] Create `packages/template-engine/tests/engineIsStateless.test.ts`: two interleaved resolutions with different players do not affect each other and the package source contains no `console`/network usage (FR-018, FR-019, research R12)
- [X] T064 Add `"@spinzy/template-engine": "*"` to `apps/mobile/package.json` dependencies, run `npm install`, and create `apps/mobile/__tests__/templateEngineInApp.test.ts` resolving a seeded template through Jest/Babel and asserting the same result as Node (FR-018); adjust `apps/mobile/jest.config.js` `transformIgnorePatterns` only if the workspace TS source is not transformed
- [X] T065 [P] Create `packages/template-engine/README.md`: purpose, public API from contracts/template-engine-api.md, issue codes, how to add a language (data-only), privacy note
- [X] T066 Run `npm test --workspace @spinzy/template-engine` and add missing tests until the coverage gate reports 100 % lines, branches and functions for `packages/template-engine/src/**` (SC-001)
- [X] T067 Run `npm run verify` (format, lint, jscpd, typecheck, all workspace tests) and fix every failure
- [X] T068 Run the manual smoke check from quickstart.md §4 and confirm the three expected outputs
- [X] T069 Run the agent check from quickstart.md §6 with `packages/template-engine/tests/fixtures/broken-templates.json` and record the result (≥ 90 % fixed on the first try, SC-007) together with the T061 timings and the SC-004 on-device hand-off in `specs/003-template-engine/evidence.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies
- **Foundational (Phase 2)**: depends on Setup — BLOCKS all stories (shared tag module, types, randomness)
- **US1 (Phase 3)**: depends on Foundational
- **US2 (Phase 4)**: depends on US1 (extends `renderTemplateText.ts` and `resolveTaskTemplate.ts`)
- **US3 (Phase 5)**: depends on US1; `tag.value-missing`/`language.tag-data-missing` tests assume US2 tags render once data is present, so run after US2
- **US4 (Phase 6)**: depends on US1 and US3 (`bindPlayers.ts`, `checkGameContext.ts`)
- **US5 (Phase 7)**: depends only on Foundational (`validateTaskTemplate` wraps the shared module); T057's preview case needs US1/US2
- **Polish (Phase 8)**: depends on all stories

### User Story Dependencies

```text
Setup → Foundational → US1 → US2 → US3 → US4
                    └──────────────────→ US5 (validation part can start right after Foundational)
```

### Within Each Story

- Tests first and failing, then implementation
- Types/data before functions, functions before orchestration (`resolveTaskTemplate.ts`), exports last

### Parallel Opportunities

- Setup: T002, T003, T004
- Foundational tests: T006–T012 all in parallel; then T015, T017 in parallel with T014/T016; T024, T025 in parallel; engine T027–T029 in parallel with the content-model work
- US1: T031 ∥ T032
- US2: T037 ∥ T038 ∥ T039, then T040 ∥ T041 ∥ T042
- US3: T046 ∥ T047, T049 ∥ T048
- US5: T056 ∥ T057 ∥ T058; US5 validation tasks can run in parallel with US1–US4
- Polish: T061 ∥ T062 ∥ T063 ∥ T065

---

## Parallel Example: User Story 2

```bash
# Tests together:
Task: "Create tests/resolveGroupAndValueTags.test.ts in packages/template-engine"
Task: "Create tests/findTagLanguageData.test.ts in packages/template-engine"
Task: "Create tests/thirdLanguageIsDataOnly.test.ts in packages/template-engine"

# Then independent sources together:
Task: "Create data/tag-language-data.json in packages/template-engine"
Task: "Create src/languageData/findTagLanguageData.ts in packages/template-engine"
Task: "Create src/resolution/sentenceStart.ts in packages/template-engine"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 Setup → Phase 2 Foundational (content-model tests green, engine types ready)
2. Phase 3 US1 → **STOP and VALIDATE**: player tags resolve fairly and distinctly
3. Continue with US2 and US3 — all three P1 stories are needed before stage 005 can show cards

### Incremental Delivery

1. Foundation → US1 (player tags) → US2 (all tags) → US3 (safe failures) = playable engine
2. US4 (person binding) unblocks ongoing tasks (006) and alternative penalties
3. US5 (validation API + parity) unblocks panel/import/MCP (015–017)
4. Polish: performance, Hermes safety, app smoke test, coverage and full verify

---

## Notes

- Tests must fail before implementation (constitution III); keep test names in domain language
- Never log or store player names (FR-019); no network APIs (constitution IV)
- `{wszyscy}`/timer wording lives only in `data/tag-language-data.json` — no language branches in code
- Commit after each task or logical group; stop at any checkpoint to validate a story
- SC-004 hand-off: stage 005 measures card resolution on a mid-low device in the running app (< 10 ms); T069 records this hand-off in `specs/003-template-engine/evidence.md`
