# Tasks: Content and localization model

**Input**: Design documents from `specs/002-content-model/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: REQUIRED — constitution principle III (Test-First, NON-NEGOTIABLE), FR-036,
SC-002 and SC-008. Within each phase, test tasks come first and MUST fail (red) before the
implementation tasks that make them pass. Tests use `node:test` + `node:assert` (research R13).

**Organization**: Tasks are grouped by user story so each story is an independently testable
increment.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: User story the task belongs to (US1–US5)
- All paths are relative to the repository root.

## Path Conventions

- Monorepo (npm workspaces); the feature lives in `packages/content-model/` (`@spinzy/content-model`, plan.md → Project Structure)
- Source: `packages/content-model/src/<feature>/`; imports use explicit `.ts` extensions (research R13)
- Tests: `packages/content-model/tests/*.test.ts`; fixtures in `packages/content-model/tests/fixtures/{valid,invalid}/`
- Generated, committed artifacts: `packages/content-model/schema/` and the `<!-- generated:* -->` sections of `packages/content-model/docs/authoring-guide.{en,pl}.md`
- Field constraints are canonical in `specs/002-content-model/data-model.md` (cited as `data-model.md Entity.field`); rule codes, severities and triggers are canonical in `specs/002-content-model/contracts/validation-rules.md`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: An empty, runnable `@spinzy/content-model` workspace wired into the existing quality gates.

- [X] T001 Create `packages/content-model/package.json` (`name: "@spinzy/content-model"`, `private: true`, `"type": "module"`, `exports` → `./src/index.ts`, `bin: { "spinzy-content": "./src/cli/validateContentSetCommand.ts" }`, scripts `test: "node --test tests/"`, `typecheck: "tsc --noEmit"`, `generate: "node scripts/generateContentArtifacts.ts"`, `validate: "node src/cli/validateContentSetCommand.ts"`), add dependency `zod@^4.6` via `npm install zod@^4.6 --workspace @spinzy/content-model` and commit the updated root `package-lock.json` (research R2, R13)
- [X] T002 [P] Create `packages/content-model/tsconfig.json` extending `../../tsconfig.base.json` with `module: "nodenext"`, `moduleResolution: "nodenext"`, `target: "es2023"`, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `allowImportingTsExtensions`, `noEmit`, `types: ["node"]`, including `src`, `scripts`, `tests` (research R13)
- [X] T003 [P] Update root `package.json`: `engines.node` → `>=22.18`, `test` → `npm test --workspaces --if-present`, add `content:validate` → `npm run validate --workspace @spinzy/content-model --` (research R13, R14)
- [X] T004 [P] Update `.jscpd.json` `path` to include `packages/content-model/src` and update `eslint.config.mjs` so the network-API ban (`no-restricted-globals`, `no-restricted-properties`, `no-restricted-imports` with `NETWORK_API_MESSAGE`) also applies to `packages/content-model/src/**/*.ts`, and Node globals are enabled for `packages/content-model/{src/cli,scripts,tests}/**` (research R14, FR-034)
- [X] T005 Create the directory skeleton with placeholder `packages/content-model/src/index.ts` (empty public API) and a smoke test `packages/content-model/tests/packageSmoke.test.ts` importing it, then run `npm ci && npm run format:check && npm run lint && npm run lint:duplication && npm run typecheck && npm test` from the repo root and fix setup until every command exits 0

**Checkpoint**: The new workspace passes all gates with no content code yet.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Single-source vocabulary, schema version, visible-character counting and the template tag tokenizer used by every story (FR-021, FR-025, FR-038).

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Tests (write first, must fail)

- [X] T006 [P] Write tests in `packages/content-model/tests/countVisibleCharacters.test.ts`: ASCII length, Polish diacritics in NFC and NFD form count as one character each, emoji with skin-tone modifier and ZWJ family emoji count as one, `isBlankText` is true for `""`, spaces, tabs and non-breaking/ideographic spaces (research R8)
- [X] T007 [P] Write tests in `packages/content-model/tests/parseTemplateTags.test.ts` for `parseTemplateTags(text)` per the grammar in `contracts/content-set-format.md` (Template text grammar): plain text → no tags; `{gracz}` and `{timer:30}` → name/parameter/visible-character position; repeated tags preserved in order; `tag.syntax` problems with `textPosition` for `{gracz` (unclosed), stray `}`, `{}`, `{Gracz}`, `{1abc}`, `{timer:abc}`, `{timer:}`, nested `{{gracz}}`; positions counted in visible characters when emoji precede the tag (research R5, R8)
- [X] T008 [P] Write tests in `packages/content-model/tests/vocabulary.test.ts`: `tagCatalog` contains exactly the nine tags of FR-025 with the requirements of research R6 (required players, allowed audiences, `requiresSponsorship`, `forbiddenInOngoing`, `allowedFields`, `placement`, `timer` parameter 5–300) per `data-model.md TemplateTag.name`, `TemplateTag.parameter`, `TemplateTag.requiredPlayers`, `TemplateTag.allowedAudiences`, `TemplateTag.requiresSponsorship`, `TemplateTag.forbiddenInOngoing`, `TemplateTag.allowedFields`, `TemplateTag.placement` (every tag has one of the three values; name/group tags `base-form`, numeric tags `agreement-neutral-number`, `timer` `standalone`), `TemplateTag.description` (both `en` and `pl` non-blank); `contentLimits` values match data-model.md §5–§7 and research R15; tag names are unique and match the grammar `name` production

### Implementation

- [X] T009 [P] Implement `SUPPORTED_SCHEMA_VERSION = { major: 1, minor: 0 }` and `parseSchemaVersion(text)` (`major.minor` → numbers or `undefined`) in `packages/content-model/src/schemaVersion.ts` (data-model.md `ContentSet.schemaVersion`)
- [X] T010 [P] Implement `countVisibleCharacters(text)` (NFC + `Intl.Segmenter` grapheme clusters) and `isBlankText(text)` in `packages/content-model/src/validation/countVisibleCharacters.ts` (research R8; makes T006 pass)
- [X] T011 [P] Implement `contentLimits` (one named constant per limit) in `packages/content-model/src/vocabulary/contentLimits.ts` covering `data-model.md Language.nativeName`, §3 `id` length, `Origin.source`, `Provenance.machineTranslationProvider`, `PackLocalization.name`, `PackLocalization.description`, `CategoryLocalization.name`, `CategoryLocalization.description`, `Task.sponsorship.sponsorName`, `TaskLocalization.title`, `TaskLocalization.body`, `TaskLocalization.alternativeBody`, `TaskLocalization.endText`, `OngoingTrait.endCondition` (`minSpins`/`maxSpins` 1–50, `minutes` 1–120), `Task.minimumPlayers` and `GAME_MINIMUM_PLAYERS = 2` (research R6, R15)
- [X] T012 [P] Implement closed lists as `as const` arrays with derived union types in `packages/content-model/src/vocabulary/closedLists.ts`: `accessPlans` (`data-model.md Pack.accessPlan`), `categoryIcons` (`Category.icon`), `categoryAccents` (`Category.accent`), `taskAudiences` (`Task.audience`), `taskIntensities` (`Task.intensity`), `workflowStatuses` (§3 `status`), `originKinds` (`Origin.kind`), `provenanceKinds` (`Provenance.kind`), `verificationStatuses` (`Provenance.verification`), `ongoingEndConditionKinds` (`OngoingTrait.endCondition`), `taskLocalizationTemplateFields` (`body`, `alternativeBody`, `endText`), plus the ID, language-code and extension-key regular expressions for `data-model.md` §3 `id`, `Language.code` and `Extensions` keys (research R10, R16)
- [X] T013 Implement `tagCatalog` (readonly `TemplateTagDefinition[]`) in `packages/content-model/src/vocabulary/tagCatalog.ts` using `closedLists.ts` and `contentLimits.ts`, with fields per `data-model.md TemplateTag.name`, `TemplateTag.parameter`, `TemplateTag.requiredPlayers`, `TemplateTag.allowedAudiences`, `TemplateTag.requiresSponsorship`, `TemplateTag.forbiddenInOngoing`, `TemplateTag.allowedFields`, `TemplateTag.placement`, `TemplateTag.description` and values from research R6; no inflection/gender tags (FR-028) (makes T008 pass)
- [X] T014 Implement `parseTemplateTags(text)` returning `{ tags: { name, parameter?, textPosition }[], syntaxProblems: { textPosition, message }[] }` in `packages/content-model/src/templateTags/parseTemplateTags.ts`, reporting positions via `countVisibleCharacters` (research R5; makes T007 pass)
- [X] T015 Export the vocabulary, `SUPPORTED_SCHEMA_VERSION`, `parseTemplateTags` and `countVisibleCharacters` from `packages/content-model/src/index.ts` and run `npm test --workspace @spinzy/content-model` until green

**Checkpoint**: Vocabulary is the single source for limits, closed lists and tags; tokenizer and character counting work.

---

## Phase 3: User Story 1 - Describe a complete content set with one schema (Priority: P1) 🎯 MVP

**Goal**: A versioned Zod schema (source of truth) with inferred types, a committed generated JSON Schema + vocabulary file, `describeTask` derived values and a PL/EN sample content set covering every task type, tag, flag, access plan and ongoing variant.

**Independent Test**: `npm test --workspace @spinzy/content-model` — `contentSetSchema` parses `examples/sample-content-set.json` without issues, `sampleContentSetCoverage` proves 100 % of task types (§2.2), tags (§2.4) and ongoing parameters (§2.3) are present, `describeTask` returns the derived values, and `generatedArtifactsAreFresh` passes.

### Tests for User Story 1 (write first, must fail) ⚠️

- [X] T016 [P] [US1] Write schema tests in `packages/content-model/tests/contentSetSchema.test.ts`: the minimal valid example from `contracts/content-set-format.md` parses; for each element schema (`languageSchema`, `packSchema`, `categorySchema`, `taskSchema`) one accepting and one rejecting case per constrained field — `data-model.md ContentSet.schemaVersion`, `ContentSet.languages`, `ContentSet.extensions`, `Language.code`, `Language.nativeName`, §3 `id` (pattern; 2 and 65 characters rejected, 3 and 64 accepted), `revision`, `origin` (`Origin.kind`, `Origin.source`), `status`, `extensions` (`Extensions` keys), `Provenance.kind`, `Provenance.sourceLanguage`, `Provenance.machineTranslationProvider`, `Provenance.verification`, `Pack.accessPlan`, `Pack.availabilityWindow`, `Pack.localizations`, `Category.packId`, `Category.icon`, `Category.accent`, `Category.displayOrder`, `Category.isAdultOnly`, `Category.localizations`, `Task.audience`, `Task.intensity`, `Task.isAdultOnly`, `Task.referencesDrinking`, `Task.minimumPlayers`, `Task.sourceLanguage`, `Task.ongoing`, `Task.sponsorship`, `Task.localizations`, `OngoingTrait.endCondition` (both `spin-count` and `duration` variants), `TaskLocalization.title`, `TaskLocalization.body`, `TaskLocalization.alternativeBody`, `TaskLocalization.endText`; unknown keys are rejected everywhere except inside `extensions` (FR-004)
- [X] T017 [P] [US1] Write `describeTask` tests in `packages/content-model/tests/describeTask.test.ts` covering every row of data-model.md §7 "Derived values": `isTimed`/`timerSeconds` from `{timer:N}`, `isOngoing`, `isSponsored`, `isEffectivelyAdultOnly` (`data-model.md Task.isAdultOnly` OR `Category.isAdultOnly`), `minimumPlayers` = max(`GAME_MINIMUM_PLAYERS`, tag `requiredPlayers` across `body`/`alternativeBody`/`endText` of all localizations, `data-model.md Task.minimumPlayers`) — `{losowy_gracz_2}` → 3; `availableLanguages` = languages localized on task, category and pack (FR-023) — signature `describeTask(task, category, pack)` per contracts/validator-interfaces.md
- [X] T018 [P] [US1] Write `packages/content-model/tests/sampleContentSetCoverage.test.ts`: `examples/sample-content-set.json` parses with `contentSetSchema`; declares `pl` and `en`; contains at least one task per kind (single, everyone, timer, ongoing single, ongoing everyone, sponsored), every tag of `tagCatalog`, every `accessPlans` value on some pack, both `OngoingTrait.endCondition` kinds including a fixed `minSpins = maxSpins`, every `taskIntensities` value, an 18+ category and an 18+ task, a task with `referencesDrinking` + `alternativeBody` and one with the flag but no alternative (FR-035, SC-001); asserts are computed from the vocabulary, not hand-listed (FR-038)
- [X] T019 [P] [US1] Write `packages/content-model/tests/generatedArtifactsAreFresh.test.ts`: runs the generator in memory and compares with committed `schema/content-set.v1.schema.json` and `schema/content-vocabulary.v1.json`; on mismatch fails with `Run: npm run generate --workspace @spinzy/content-model` (FR-038, contracts/validator-interfaces.md Generator script)

### Implementation for User Story 1

- [X] T020 [US1] Implement shared Zod building blocks in `packages/content-model/src/contentSet/contentSetSchema.ts`: `extensionsSchema` (`data-model.md Extensions` keys), `originSchema` (`Origin.kind`, `Origin.source`), `provenanceSchema` (`Provenance.kind`, `Provenance.sourceLanguage`, `Provenance.machineTranslationProvider` required only for `machine-translation`, `Provenance.verification`), `languageSchema` (`Language.code`, `Language.nativeName`), and common element fields (§3 `id`, `revision`, `origin`, `status`, `extensions`), all `z.strictObject` and built only from `vocabulary/` constants (research R2, FR-004). Blank/visible-length checks are semantic rules (US2), so string schemas here constrain only type, pattern, enum and the §3 `id` length 3–64 (reported as `structure.invalid-value`)
- [X] T021 [US1] Add `packSchema` (`data-model.md Pack.accessPlan`, `Pack.availabilityWindow` RFC 3339 date-times with offset, `Pack.localizations` ≥ 1 with `PackLocalization.name`, `PackLocalization.description`, `PackLocalization.provenance`) and `categorySchema` (`Category.packId`, `Category.icon`, `Category.accent`, `Category.displayOrder`, `Category.isAdultOnly`, `Category.localizations` ≥ 1 with `CategoryLocalization.name`, `CategoryLocalization.description`, `CategoryLocalization.provenance`) in `packages/content-model/src/contentSet/contentSetSchema.ts`
- [X] T022 [US1] Add `taskSchema` (`data-model.md Task.categoryId`, `Task.audience`, `Task.intensity`, `Task.isAdultOnly`, `Task.referencesDrinking`, `Task.minimumPlayers`, `Task.sourceLanguage`, `Task.ongoing` with `OngoingTrait.endCondition` as a `kind`-discriminated union, `Task.sponsorship.sponsorName`, `Task.localizations` ≥ 1 with `TaskLocalization.title`, `TaskLocalization.body`, `TaskLocalization.alternativeBody`, `TaskLocalization.endText`, `TaskLocalization.provenance`) and the root `contentSetSchema` (`data-model.md ContentSet.$schema`, `ContentSet.schemaVersion`, `ContentSet.languages` ≥ 1, `ContentSet.packs`, `ContentSet.categories`, `ContentSet.tasks`, `ContentSet.extensions`) in `packages/content-model/src/contentSet/contentSetSchema.ts`; export the per-element schemas for the validator's per-element structure phase (research R4) (makes T016 pass)
- [X] T023 [US1] Create `z.infer` types `ContentSet`, `Language`, `Pack`, `PackLocalization`, `Category`, `CategoryLocalization`, `Task`, `TaskLocalization`, `OngoingTrait`, `Provenance`, `Origin` in `packages/content-model/src/contentSet/contentSetTypes.ts`
- [X] T024 [US1] Implement `deriveMinimumPlayers(task)` in `packages/content-model/src/templateTags/deriveMinimumPlayers.ts` (uses `parseTemplateTags`, `tagCatalog`, `GAME_MINIMUM_PLAYERS`, `data-model.md Task.minimumPlayers`) and `describeTask(task, category, pack)` returning `TaskDescription` in `packages/content-model/src/tasks/describeTask.ts` (data-model.md §7 Derived values, research R7) (makes T017 pass)
- [X] T025 [US1] Implement `packages/content-model/scripts/generateContentArtifacts.ts` with an exported pure `buildContentArtifacts()` (used by T019) and a CLI entry that writes `schema/content-set.v1.schema.json` (`z.toJSONSchema(contentSetSchema)`, draft 2020-12, `$id`, `title`, stable key order) and `schema/content-vocabulary.v1.json` (schema version, `tagCatalog`, closed lists, `contentLimits`, `GAME_MINIMUM_PLAYERS`); output formatted with 2-space JSON + trailing newline so Prettier leaves it unchanged; run `npm run generate --workspace @spinzy/content-model` and commit both files (research R2; makes T019 pass)
- [X] T026 [US1] Create `packages/content-model/examples/sample-content-set.json` (`$schema` → `../schema/content-set.v1.schema.json`, `schemaVersion: "1.0"`, `pl` + `en`) with packs for every `accessPlans` value (one seasonal with `availabilityWindow`), categories using prototype icons/accents and values from `design/lib/game-data.ts` (rewritten gender-neutrally, no code copied), and tasks covering everything listed in T018, including a sponsored task with `{sponsor}`, an ongoing single task (`spin-count`) and an ongoing everyone task (`duration`) with `endText`, `{losowy_gracz_2}`, `{nastepny_gracz}`, `{liczba_graczy}`, `{numer_rundy}`, a machine-translated localization with provider and source language, and texts within `contentLimits` (FR-035; makes T018 pass)
- [X] T027 [US1] Export `contentSetSchema`, per-element schemas, all inferred types, `describeTask`, `deriveMinimumPlayers` and `TaskDescription` from `packages/content-model/src/index.ts` and run `npm test --workspace @spinzy/content-model && npm run typecheck` until green

**Checkpoint**: US1 delivers a machine-readable schema (TS + JSON Schema), derived task descriptions and a complete sample — usable by stages 003/004/009 even before the semantic validator exists.

---

## Phase 4: User Story 2 - Validate content with a readable error report (Priority: P1)

**Goal**: `validateContentSet` (document → version → structure → semantics pipeline) reporting every problem in one pass with stable rule codes, JSON Pointer paths, expected/actual values and actionable English messages; text formatter; non-interactive CLI with exit codes 0/1/2; release mode.

**Independent Test**: `npm test --workspace @spinzy/content-model` — `invalidFixtures` reports exactly the manifest's rule code and field path for every fixture, `ruleCoverage` passes, the sample is valid in both modes, `libraryAndCliAgree` passes, `validatesLargeContentSetWithinBudget` < 5 s; `npm run content:validate -- packages/content-model/examples/sample-content-set.json` exits 0.

> Rule codes in this phase: every code in `contracts/validation-rules.md` **except** `availability.missing-parent-localization` and `public-layer.word-list-missing`, which are added in US3.

### Tests for User Story 2 (write first, must fail) ⚠️

- [X] T028 [US2] Create `packages/content-model/tests/fixtures/invalid/manifest.json` listing, for every US2 rule code from `contracts/validation-rules.md`, the fixture file name `<ruleCode>.content-set.json`, the expected `ruleCode`, `severity`, `fieldPath`, `mode` (`release` only for `release.published-references-unpublished`), and `validFixture` (the sample or a file in `tests/fixtures/valid/` containing the construct the rule guards); each fixture must produce exactly one issue (plus no other errors)
- [X] T029 [P] [US2] Write `packages/content-model/tests/invalidFixtures.test.ts`: for each manifest entry read the fixture as text, run it through `parseContentSetJson` + `validateContentSet` with the given mode and assert exactly one issue with the expected `ruleCode`, `severity` and `fieldPath`, and that `message` is non-blank and names the element and field (SC-002, SC-003)
- [X] T030 [P] [US2] Write `packages/content-model/tests/ruleCoverage.test.ts`: the set of codes in `src/validation/validationRuleCodes.ts` equals the set of manifest `ruleCode`s and of fixture files on disk (no orphans either way), and for every manifest entry its `validFixture` exists and validates with zero issues carrying that `ruleCode` (SC-008)
- [X] T031 [P] [US2] Write `packages/content-model/tests/validateContentSet.test.ts`: sample valid in `authoring` and `release` modes with zero errors; a document with several unrelated errors returns all of them at once (FR-031); a structurally broken task does not cause `reference.missing-category` for tasks pointing at its sibling category (research R4); `document.*`/`schema.*` gates return a single issue and stop; never throws for JSON-compatible inputs (`null`, number, array, deeply nested); `text.blank`/`text.too-long` reported for `data-model.md Origin.source` (> 200) and `Provenance.machineTranslationProvider` (> 100); report shape per `data-model.md ValidationIssue.severity`, `ValidationIssue.ruleCode`, `ValidationIssue.elementType`, `ValidationIssue.elementId`, `ValidationIssue.language`, `ValidationIssue.fieldPath`, `ValidationIssue.message`, `ValidationIssue.expected`, `ValidationIssue.actual`, `ValidationIssue.textPosition` (optional keys omitted, not `null`); `isValid ⇔ errorCount === 0`; issue ordering and byte-identical `JSON.stringify` on repeated runs (contracts/validator-interfaces.md Rules, SC-005)
- [X] T032 [P] [US2] Write `packages/content-model/tests/formatValidationReportAsText.test.ts` asserting the text layout of `contracts/validator-interfaces.md` (Text format): header with VALID/INVALID, schema version, mode and counts; issues grouped by element; `(at character N)` when `textPosition` is set; expected-value line
- [X] T033 [P] [US2] Write `packages/content-model/tests/validateContentSetCommand.test.ts` spawning `node src/cli/validateContentSetCommand.ts` with `node:child_process`: sample → exit 0; an invalid fixture → exit 1; `document.unreadable` fixture → exit 1 with structured report; missing file → exit 2 with one-line stderr; unknown option / bad `--mode` value / no argument → exit 2 with usage on stderr; `--format json` prints exactly one JSON document; no ANSI colour codes when stdout is not a TTY (contracts/validator-interfaces.md CLI)
- [X] T034 [P] [US2] Write `packages/content-model/tests/libraryAndCliAgree.test.ts`: CLI `--format json` stdout for the sample (both modes) is byte-identical to `JSON.stringify(validateContentSet(...))` output as the CLI prints it (SC-005)
- [X] T035 [P] [US2] Write `packages/content-model/tests/validatesLargeContentSetWithinBudget.test.ts` generating 5 000 tasks × 3 languages in memory (third language reusing the sample's pack/category localizations) and asserting that the `validateContentSet` call alone (timer started after generation) finishes in < 5 s with zero errors (SC-006, research R18)
- [X] T036 [P] [US2] Create document/version/structure fixtures in `packages/content-model/tests/fixtures/invalid/`: `document.unreadable` (truncated JSON), `document.not-a-content-set` (array root), `schema.unsupported-major-version` (`"2.0"`), `schema.unsupported-minor-version` (`"1.1"`), `structure.unknown-field`, `structure.missing-field` (machine translation without `machineTranslationProvider`), `structure.invalid-type`, `structure.invalid-value` (`.content-set.json` each, otherwise a copy-minimal valid set)
- [X] T037 [P] [US2] Create identifier/reference/localization fixtures in `packages/content-model/tests/fixtures/invalid/`: `identifier.duplicate` (new task reusing a retired task's ID), `language.duplicate`, `reference.missing-pack`, `reference.missing-category`, `reference.undeclared-language`, `task.source-localization-missing`, `provenance.inconsistent-source-language`
- [X] T038 [P] [US2] Create text and public-layer fixtures in `packages/content-model/tests/fixtures/invalid/`: `text.blank` (whitespace-only title), `text.too-long` (body of 281 visible characters including emoji and diacritics), `public-layer.forbidden-word` (pack name containing a whole forbidden word, case-differing); add a valid fixture `packages/content-model/tests/fixtures/valid/public-layer-substring.content-set.json` where a name contains a forbidden word only as a substring (e.g. "piwonia") and must stay valid (FR-011 clarification)
- [X] T039 [P] [US2] Create tag and timer fixtures in `packages/content-model/tests/fixtures/invalid/`: `tag.syntax` (`{timer:abc}`), `tag.unknown` (`{gracz_x}`), `tag.not-allowed-for-audience` (`{gracz}` in an `everyone` task's `endText`), `tag.not-allowed-in-field` (tag in `title`), `tag.sponsor-outside-sponsored-task`, `tag.localization-mismatch` (EN `{timer:45}` vs PL `{timer:30}`), `timer.multiple`, `timer.out-of-range` (`{timer:301}`), `timer.in-ongoing-task`; add `packages/content-model/tests/fixtures/valid/tag-boundaries.content-set.json` with `{timer:5}`, `{timer:300}`, `{wszyscy}` in a single task and reordered tags across localizations (valid side, SC-008)
- [X] T040 [P] [US2] Create ongoing/alternative/players/catalog/release fixtures in `packages/content-model/tests/fixtures/invalid/`: `ongoing.spin-range-order`, `ongoing.end-text-missing`, `ongoing.end-text-unexpected`, `alternative.without-drinking-flag`, `alternative.tag-mismatch`, `task.minimum-players-below-derived` (`{losowy_gracz_2}` with `minimumPlayers: 2`), `pack.availability-window-order`, `pack.without-categories`, `category.without-tasks` (published category whose only task is retired), `category.no-published-tasks` (published category with a non-retired draft task only), `release.published-references-unpublished`

### Implementation for User Story 2

- [X] T041 [US2] Define `validationRuleCodes` (`as const` list of every US2 rule code with its severity and release-only flag, from `contracts/validation-rules.md`) in `packages/content-model/src/validation/validationRuleCodes.ts` and the report types `ValidationMode`, `ValidationIssue` (`data-model.md ValidationIssue.severity`, `ValidationIssue.ruleCode`, `ValidationIssue.elementType`, `ValidationIssue.elementId`, `ValidationIssue.language`, `ValidationIssue.fieldPath`, `ValidationIssue.message`, `ValidationIssue.expected`, `ValidationIssue.actual`, `ValidationIssue.textPosition`) and `ValidationReport` in `packages/content-model/src/validation/validationReport.ts`, plus an `IssueCollector` helper that builds messages in the "what, where, how to fix" style of `contracts/validation-rules.md` (Message style)
- [X] T042 [US2] Implement `parseContentSetJson(text)` in `packages/content-model/src/validation/parseContentSetJson.ts` returning either the parsed document or a report with a single `document.unreadable` issue including line/column (strip UTF-8 BOM)
- [X] T043 [US2] Implement the pipeline in `packages/content-model/src/validation/validateContentSet.ts`: document gate (`document.not-a-content-set`), version gate via `parseSchemaVersion` (`data-model.md ContentSet.schemaVersion`; `schema.unsupported-major-version`, `schema.unsupported-minor-version`, a string not matching `major.minor` → single `structure.invalid-value` at `/schemaVersion`; each stops), root envelope then per-element structure validation with Zod mapped to `structure.unknown-field`/`missing-field`/`invalid-type`/`invalid-value` with JSON Pointer `fieldPath` and element IDs, ID registration for structurally invalid elements, a `Map`-based index, a semantic rule registry `packages/content-model/src/validation/rules/semanticRules.ts` (empty array at this step), deterministic sorting and counts (research R4, R18; contracts/validator-interfaces.md Rules)
- [X] T044 [P] [US2] Implement identifier and reference rules in `packages/content-model/src/validation/rules/identifierAndReferenceRules.ts`: `identifier.duplicate` per element type naming any retired holder (`data-model.md` §3 `id`, `status`), `language.duplicate` (`Language.code`), `reference.missing-pack` (`Category.packId`), `reference.missing-category` (`Task.categoryId`), `reference.undeclared-language` (localization keys of `Pack.localizations`/`Category.localizations`/`Task.localizations`, `Task.sourceLanguage`, `Provenance.sourceLanguage`)
- [X] T045 [P] [US2] Implement localization/provenance rules in `packages/content-model/src/validation/rules/localizationRules.ts`: `task.source-localization-missing` (`data-model.md Task.sourceLanguage`), `provenance.inconsistent-source-language` (`Provenance.kind`, `Provenance.sourceLanguage`)
- [X] T046 [P] [US2] Implement text rules in `packages/content-model/src/validation/rules/textRules.ts` using `countVisibleCharacters`/`isBlankText` and `contentLimits`: `text.blank` and `text.too-long` (`expected` = limit, `actual` = length) for `data-model.md Language.nativeName`, `PackLocalization.name`, `PackLocalization.description`, `CategoryLocalization.name`, `CategoryLocalization.description`, `Task.sponsorship.sponsorName`, `TaskLocalization.title`, `TaskLocalization.body`, `TaskLocalization.alternativeBody`, `TaskLocalization.endText`, `Origin.source` (≤ 200), `Provenance.machineTranslationProvider` (≤ 100)
- [X] T047 [P] [US2] Create the single forbidden-word data file `packages/content-model/data/public-layer-forbidden-words.json` (`{ "pl": [...], "en": [...] }`, every inflected form listed, lower-case; outside `src/` so adding a language is data-only, FR-011) and a generic loader `packages/content-model/src/vocabulary/publicLayerForbiddenWords.ts` (JSON import `with { type: 'json' }`, lookup by language code, no per-language code); implement `public-layer.forbidden-word` in `packages/content-model/src/validation/rules/publicLayerRules.ts` with `Intl.Segmenter(language, { granularity: 'word' })` + `toLocaleLowerCase(language)` whole-word matching on `data-model.md PackLocalization.name`, `PackLocalization.description`, `CategoryLocalization.name`, `CategoryLocalization.description` (research R9, FR-011)
- [X] T048 [P] [US2] Implement tag rules in `packages/content-model/src/validation/rules/tagRules.ts` driven only by `tagCatalog` data (no per-tag branches): `tag.syntax` (with `textPosition`), `tag.unknown` (`expected` = catalog names), `tag.not-allowed-for-audience` (`data-model.md Task.audience`), `tag.not-allowed-in-field` (`TaskLocalization.title` has no tags; `TemplateTag.allowedFields`), `tag.sponsor-outside-sponsored-task` (`Task.sponsorship`), `tag.localization-mismatch` comparing `name[:parameter]` sets of `TaskLocalization.body` and of `TaskLocalization.endText` across localizations (FR-026); parse each text once and cache per localization (research R18)
- [X] T049 [P] [US2] Implement timer and ongoing rules in `packages/content-model/src/validation/rules/timerAndOngoingRules.ts`: `timer.multiple`, `timer.out-of-range` (`TemplateTag.parameter` of `timer`), `timer.in-ongoing-task` (`data-model.md Task.ongoing`; only `body`/`alternativeBody`, `{timer}` in `endText` is left to `tag.not-allowed-in-field`), `ongoing.spin-range-order` (`OngoingTrait.endCondition` `minSpins`/`maxSpins`), `ongoing.end-text-missing` and `ongoing.end-text-unexpected` (`TaskLocalization.endText`)
- [X] T050 [P] [US2] Implement alternative-penalty rules in `packages/content-model/src/validation/rules/alternativeRules.ts`: `alternative.without-drinking-flag` (`data-model.md Task.referencesDrinking`, `TaskLocalization.alternativeBody`), `alternative.tag-mismatch` (tag set of `TaskLocalization.alternativeBody` vs `TaskLocalization.body` of the same localization)
- [X] T051 [P] [US2] Implement catalog rules in `packages/content-model/src/validation/rules/catalogRules.ts`: `task.minimum-players-below-derived` (`data-model.md Task.minimumPlayers` vs `deriveMinimumPlayers`, `expected` = derived), `pack.availability-window-order` (`Pack.availabilityWindow`), warnings `pack.without-categories`, `category.without-tasks`, `category.no-published-tasks` (§3 `status`, retired elements ignored; `no-published-tasks` only when the category has ≥ 1 non-retired task and none is published, so a category with only retired tasks yields just `category.without-tasks`)
- [X] T052 [P] [US2] Implement the release-only rule `release.published-references-unpublished` in `packages/content-model/src/validation/rules/releaseRules.ts` (published task → non-published category, published category → non-published pack; `data-model.md` §3 `status`; research R11, FR-030)
- [X] T053 [US2] Register every rule group from T044–T052 in `packages/content-model/src/validation/rules/semanticRules.ts` (release rules only when `mode === 'release'`) and run `npm test --workspace @spinzy/content-model` until `invalidFixtures`, `ruleCoverage` and `validateContentSet` pass
- [X] T054 [P] [US2] Implement `formatValidationReportAsText(report)` in `packages/content-model/src/reporting/formatValidationReportAsText.ts` per contracts/validator-interfaces.md (Text format) without the completeness table (added in US3) (makes T032 pass)
- [X] T055 [US2] Implement the CLI in `packages/content-model/src/cli/validateContentSetCommand.ts` (`#!/usr/bin/env node`, `node:util` `parseArgs`): arguments `<file> [--mode authoring|release] [--format text|json]`, optional leading `validate` subcommand for the `spinzy-content validate` bin form, exit codes 0/1/2, report on stdout, usage/IO errors on stderr, uses `parseContentSetJson` + `validateContentSet` + `formatValidationReportAsText` (makes T033, T034 pass)
- [X] T056 [US2] Export `validateContentSet`, `parseContentSetJson`, `formatValidationReportAsText`, `ValidationReport`, `ValidationIssue`, `ValidationMode` and `validationRuleCodes` from `packages/content-model/src/index.ts`; run `npm run content:validate -- packages/content-model/examples/sample-content-set.json` (exit 0) and `npm test --workspace @spinzy/content-model` (incl. T035 budget) until green

**Checkpoint**: Content can be validated as a library and from the CLI; every rule has a failing fixture and a valid case.

---

## Phase 5: User Story 3 - Add a new language through data only (Priority: P2)

**Goal**: Language completeness report, availability inheritance warning, missing word-list warning, and proof that a third language needs only data.

**Independent Test**: `thirdLanguageIsDataOnly` validates `tests/fixtures/valid/third-language.content-set.json` (sample + partial `de`) as valid with `de` completeness < 100 % and only warnings; `computeLanguageCompleteness` tests pass; `git diff --stat packages/content-model/src` stays empty after adding the fixture.

### Tests for User Story 3 (write first, must fail) ⚠️

- [X] T057 [P] [US3] Write `packages/content-model/tests/computeLanguageCompleteness.test.ts` per `data-model.md LanguageCompleteness.packs`, `LanguageCompleteness.categories`, `LanguageCompleteness.tasks` (`total`, `localized`, `verified`, `localizedPercent`, `verifiedPercent`; `available` on `LanguageCompleteness.tasks` only): retired elements excluded, `verified` counts `auto-verified` and `human-verified` (`Provenance.verification`), `available` applies pack → category → task inheritance (FR-023), one-decimal rounding, `total = 0` → 100 %, one entry per declared language in declaration order
- [X] T058 [P] [US3] Write `packages/content-model/tests/thirdLanguageIsDataOnly.test.ts` validating `tests/fixtures/valid/third-language.content-set.json`: `isValid` true, warnings limited to `public-layer.word-list-missing` and `availability.missing-parent-localization`, `de` completeness < 100 %, a task without a `de` localization is absent from `describeTask(...).availableLanguages` (no fallback language, US3 scenario 2); a machine-translated `de` localization keeps provider, `sourceLanguage` and verification (US3 scenario 4)
- [X] T059 [P] [US3] Add invalid fixtures `availability.missing-parent-localization.content-set.json` (task localized in `en` while its category has only `pl`) and `public-layer.word-list-missing.content-set.json` (declared `de`, no list) in `packages/content-model/tests/fixtures/invalid/` and their entries (`severity: "warning"`) in `packages/content-model/tests/fixtures/invalid/manifest.json`
- [X] T060 [P] [US3] Extend `packages/content-model/tests/validateContentSet.test.ts` and `packages/content-model/tests/formatValidationReportAsText.test.ts` to expect `languageCompleteness` in the report whenever the version gate passes and the completeness table in the text output (contracts/validator-interfaces.md)
- [X] T061 [US3] Create `packages/content-model/tests/fixtures/valid/third-language.content-set.json`: the sample plus `{ "code": "de", "nativeName": "Deutsch" }`, `de` localizations for one pack, its categories and part of their tasks (one machine-translated, one human-translated) — data only

### Implementation for User Story 3

- [X] T062 [US3] Implement `computeLanguageCompleteness(contentSet)` in `packages/content-model/src/completeness/computeLanguageCompleteness.ts` reusing the availability logic of `describeTask` (no duplication) (makes T057 pass)
- [X] T063 [US3] Add `availability.missing-parent-localization` and `public-layer.word-list-missing` to `packages/content-model/src/validation/validationRuleCodes.ts`; implement them in `packages/content-model/src/validation/rules/availabilityRules.ts` (task localization keys vs `data-model.md Category.localizations`/`Pack.localizations`) and in `packages/content-model/src/validation/rules/publicLayerRules.ts` (declared `Language.code` without an entry in `data/public-layer-forbidden-words.json`); register in `packages/content-model/src/validation/rules/semanticRules.ts`
- [X] T064 [US3] Attach `languageCompleteness` to the report in `packages/content-model/src/validation/validateContentSet.ts` and render the completeness table in `packages/content-model/src/reporting/formatValidationReportAsText.ts`; export `computeLanguageCompleteness` and `LanguageCompleteness` from `packages/content-model/src/index.ts`; run `npm test --workspace @spinzy/content-model` until T057–T060 pass and confirm `git diff --stat packages/content-model/src` is unaffected by T061 alone

**Checkpoint**: Adding a language is data-only, and completeness per language is reported.

---

## Phase 6: User Story 4 - Guidelines for neutral and safe content (Priority: P2)

**Goal**: PL and EN authoring guides covering gender-neutral writing, tags, limits, intensity/18+, participant safety, public layer, alternative penalties and versioning — with tag/limit/closed-list tables generated from the vocabulary.

**Independent Test**: `generatedArtifactsAreFresh` covers the guide sections; `authoringGuide` test finds ≥ 5 PL "incorrect → correct" pairs and one row per catalog tag; the sample passes a review against the guide.

### Tests for User Story 4 (write first, must fail) ⚠️

- [X] T065 [P] [US4] Write `packages/content-model/tests/authoringGuide.test.ts`: both `docs/authoring-guide.en.md` and `docs/authoring-guide.pl.md` exist, contain the `<!-- generated:tags -->`, `<!-- generated:limits -->`, `<!-- generated:closed-lists -->` sections, every `tagCatalog` name appears in the tags section with description and example, the PL guide's gender-neutral section has ≥ 5 "incorrect → correct" example pairs, and both guides contain a "tag positions" section with at least one allowed and one forbidden example for each `placement` value (`base-form`, `agreement-neutral-number`, `standalone`) (FR-028, FR-037) (US4 scenarios 1–2)
- [X] T066 [P] [US4] Extend `packages/content-model/tests/generatedArtifactsAreFresh.test.ts` to compare the generated guide sections of both guides with `buildContentArtifacts()` output

### Implementation for User Story 4

- [X] T067 [US4] Extend `packages/content-model/scripts/generateContentArtifacts.ts` to render the `tags` (name, parameter, required players, audiences, constraints, `TemplateTag.placement`, `TemplateTag.description` in the guide's language, example), `limits` (from `contentLimits`) and `closed-lists` tables and replace the content between `<!-- generated:<section> -->` and `<!-- /generated:<section> -->` markers in both guides; idempotent (research R17, FR-038)
- [X] T068 [P] [US4] Write `packages/content-model/docs/authoring-guide.en.md` (FR-037): purpose and audience (agents + editors), document structure overview linking `schema/content-set.v1.schema.json`, gender-neutral writing in EN and PL with examples, tag usage, tag positions without inflection or agreement per `placement` (FR-028): `base-form` for every name/group tag incl. `{wszyscy}` and `{sponsor}` (allowed: „{gracz}, opowiedz…”, „{wszyscy} piją”, „Sponsor: {sponsor}”; forbidden: „daj {gracz}…”, „od {sponsor}”), `agreement-neutral-number` (allowed: „Liczba graczy: {liczba_graczy}”, „Runda {numer_rundy}”; forbidden: „{liczba_graczy} graczy”), `standalone` (allowed: „Opowiedz dowcip. {timer:30}”; forbidden: „masz {timer:30} sekund”), with EN equivalents, length limits, choosing intensity and 18+, participant safety rules (§4.5: no dangerous acts, humiliation, pressure to drink), public layer (no alcohol in pack/category names/descriptions), alternative penalties, sponsored tasks, ongoing tasks, provenance/verification, writer contracts (immutable IDs, `revision` increments, retired IDs never reused), validation workflow (`npm run content:validate`), and link to `docs/schema-versioning.md`; generated-section markers left for T067
- [X] T069 [P] [US4] Write `packages/content-model/docs/authoring-guide.pl.md` with the same structure as T068 in Polish, including the per-`placement` allowed/forbidden tag examples in Polish and ≥ 5 gender-neutral "niepoprawnie → poprawnie" pairs (e.g. „podzieliłeś się” → „zdarzyło ci się podzielić”)
- [X] T070 [US4] Run `npm run generate --workspace @spinzy/content-model`, commit the filled guide sections and run `npm test --workspace @spinzy/content-model` until T065–T066 pass
- [X] T071 [US4] Review every task text in `packages/content-model/examples/sample-content-set.json` against the guides (no gendered forms toward players, every tag only in a position allowed by its `placement` per FR-028, safety and public-layer rules, intensity fits) and fix any deviation; re-run the sample validation (US4 scenario 3)

**Checkpoint**: Authors (human or AI) have a guide consistent with the validator by construction.

---

## Phase 7: User Story 5 - Evolve the schema without breaking content (Priority: P3)

**Goal**: Documented semantic versioning rules, minor-version compatibility proven by tests, and a designated extensions area.

**Independent Test**: `schemaVersionCompatibility` test — a `1.0` set is accepted by a validator configured as `1.1`, `2.0` is rejected with one readable error; the extensions valid fixture passes while an unknown field outside `extensions` fails.

### Tests for User Story 5 (write first, must fail) ⚠️

- [X] T072 [P] [US5] Write `packages/content-model/tests/schemaVersionCompatibility.test.ts` for a pure `checkSchemaVersion(declared, supported)`: `1.0` under supported `{1,1}` → accepted; `1.1` under `{1,0}` → `schema.unsupported-minor-version`; `2.0` → `schema.unsupported-major-version` with `expected` `1.x`; malformed versions (`"1"`, `"1.0.0"`, `"v1.0"`) → a single `structure.invalid-value` at `/schemaVersion` that stops validation (`data-model.md ContentSet.schemaVersion`; task-specific narrowing: the format check belongs to the version gate) (US5 scenario 1)
- [X] T073 [P] [US5] Create `packages/content-model/tests/fixtures/valid/extensions.content-set.json` with namespaced keys (`data-model.md Extensions` keys, e.g. `spinzy.panel`) and arbitrary JSON values at root and in a pack, category and task, and add a case to `packages/content-model/tests/validateContentSet.test.ts` asserting it is valid while the same key outside `extensions` yields `structure.unknown-field` (US5 scenario 2)

### Implementation for User Story 5

- [X] T074 [US5] Extract the version gate into `checkSchemaVersion(declared, supported = SUPPORTED_SCHEMA_VERSION)` in `packages/content-model/src/schemaVersion.ts` and use it from `packages/content-model/src/validation/validateContentSet.ts` (makes T072 pass, no behaviour change for the existing fixtures)
- [X] T075 [P] [US5] Write `packages/content-model/docs/schema-versioning.md`: `major.minor` rules and examples from `contracts/content-set-format.md` (Versioning rules), what each validator version accepts, how to add a closed-list value/tag/limit (minor) vs breaking changes (major + migration note), stable rule codes, generated artifact naming (`content-set.v<major>.schema.json`), and the reserved future major change for inflection/gender tags (FR-028) (US5 scenario 3)

**Checkpoint**: Schema evolution rules are documented and enforced by tests.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Documentation, repository integration and end-to-end validation.

- [X] T076 [P] Create `packages/content-model/README.md`: purpose, library API summary linking `specs/002-content-model/contracts/validator-interfaces.md`, CLI usage and exit codes, `npm run generate`, links to the guides and `docs/schema-versioning.md`
- [X] T077 [P] Update root `README.md` command table with `npm run content:validate -- <file> [--mode] [--format]`, note that `npm test` runs all workspaces and that `lint:duplication` also covers `packages/content-model/src`
- [X] T078 Review `packages/content-model/src/` against the constitution (principle I names and one rule group per file, II no duplicated lists — every list comes from `vocabulary/`, IV no network APIs, V no language-specific branches in rules) and refactor findings
- [X] T079 Run `npm run verify` from the repo root and fix every failure (format, lint, jscpd, typecheck, all workspace tests)
- [X] T080 Run every scenario in `specs/002-content-model/quickstart.md` §1–§7 (CLI exit codes 0/1/2, JSON format, release mode, unsupported/broken documents, third language, generator idempotency via `git status --porcelain packages/content-model`) and fix deviations
- [X] T081 Perform the agent checks of `specs/002-content-model/quickstart.md` §8 — SC-003 (agent fixes ≥ 90 % of invalid-fixture errors from JSON reports only) and SC-007 (10 tasks written from `authoring-guide.en.md` only validate with 0 errors, contain no gendered forms toward players and use every tag only in a position allowed by its `placement`, FR-028) — and record the results in `specs/002-content-model/evidence.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories
- **US1 (Phase 3)**: Depends on Foundational
- **US2 (Phase 4)**: Depends on Foundational and US1 (validates against the US1 schema; uses the sample as the valid case)
- **US3 (Phase 5)**: Depends on US2 (adds rules and completeness to the validator report)
- **US4 (Phase 6)**: Depends on US1 (generator, vocabulary, sample); independent of US2/US3 except the guide's validation-workflow section referencing the CLI (text only)
- **US5 (Phase 7)**: Depends on US2 (version gate and structure phase)
- **Polish (Phase 8)**: Depends on all user stories

### User Story Dependencies

```mermaid
graph LR
  Setup --> Foundational --> US1
  US1 --> US2
  US1 --> US4
  US2 --> US3
  US2 --> US5
  US3 --> Polish
  US4 --> Polish
  US5 --> Polish
```

### Within Each User Story

- Tests and fixtures MUST be written and FAIL before implementation
- Vocabulary → schema → types → derived logic → generator/sample (US1)
- Manifest → fixtures → rule codes/report types → pipeline → rule groups → registration → formatter → CLI (US2)
- Run the package tests at each checkpoint before moving on

### Parallel Opportunities

- Setup: T002, T003, T004 in parallel after T001
- Foundational: tests T006–T008 together; T009–T012 together; then T013 → T014
- US1: tests T016–T019 together; T023 after T022 (same schema module)
- US2: tests T029–T035 and fixtures T036–T040 together after T028; rule groups T044–T052 together after T043; T054 in parallel with T053
- US3: T057–T060 together
- US4 can run in parallel with US2/US3/US5 once US1 is done; T068 and T069 in parallel
- US5: T072, T073 together; T075 in parallel with T074
- Polish: T076, T077 together

---

## Parallel Example: User Story 2

```bash
# After the manifest (T028), write all tests and fixtures together:
Task: "Write invalidFixtures test in packages/content-model/tests/invalidFixtures.test.ts"
Task: "Write ruleCoverage test in packages/content-model/tests/ruleCoverage.test.ts"
Task: "Write CLI test in packages/content-model/tests/validateContentSetCommand.test.ts"
Task: "Create tag and timer fixtures in packages/content-model/tests/fixtures/invalid/"
Task: "Create ongoing/alternative/players/catalog/release fixtures in packages/content-model/tests/fixtures/invalid/"

# After the pipeline (T043), implement rule groups together:
Task: "Implement tag rules in packages/content-model/src/validation/rules/tagRules.ts"
Task: "Implement timer and ongoing rules in packages/content-model/src/validation/rules/timerAndOngoingRules.ts"
Task: "Implement catalog rules in packages/content-model/src/validation/rules/catalogRules.ts"
```

## Parallel Example: User Story 1

```bash
Task: "Write schema tests in packages/content-model/tests/contentSetSchema.test.ts"
Task: "Write describeTask tests in packages/content-model/tests/describeTask.test.ts"
Task: "Write sampleContentSetCoverage test in packages/content-model/tests/sampleContentSetCoverage.test.ts"
Task: "Write generatedArtifactsAreFresh test in packages/content-model/tests/generatedArtifactsAreFresh.test.ts"
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2, both P1)

1. Phase 1 Setup → Phase 2 Foundational
2. Phase 3 US1 → **validate**: schema, generated JSON Schema, sample coverage
3. Phase 4 US2 → **validate**: every fixture, CLI, parity, performance
4. Stop here for the MVP: stage 003 (template engine) and 009 (built-in content) can start

### Incremental Delivery

1. Setup + Foundational → foundation ready
2. US1 → schema and sample usable by consumers
3. US2 → validator gate for agents and CI (MVP complete)
4. US3 → third language and completeness report
5. US4 → authoring guides (can be done in parallel with US2/US3)
6. US5 → versioning documentation and compatibility tests
7. Polish → `npm run verify`, quickstart, agent evidence

---

## Notes

- [P] tasks = different files, no dependency on an incomplete task
- `manifest.json`, `semanticRules.ts`, `validationRuleCodes.ts` and `index.ts` are shared files — tasks touching them are sequential
- Commit after each task or logical group; stop at any checkpoint to validate the story independently
- Never hand-copy a list from `vocabulary/` into docs, tests or rules (FR-038); derive it
