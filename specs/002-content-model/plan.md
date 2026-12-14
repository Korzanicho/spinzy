# Implementation Plan: Content and localization model

**Branch**: `korzanicho-002-content-model` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-content-model/spec.md`

## Summary

A versioned, language-independent format for Spinzy game content (packs, categories, tasks
and their per-language localizations), with an offline validator that reports every problem
in one pass with a stable rule code, location and fix hint. It also includes an authoring
guide for humans and AI agents and a sample PL/EN content set that covers every task type,
tag and ongoing-task parameter. Technical approach: a new workspace package
**`@spinzy/content-model`** (`packages/content-model`). Zod 4 is the single source of the
schema. A committed, generated JSON Schema (draft 2020-12) and vocabulary JSON are checked
by a freshness test. A custom template-tag tokenizer and semantic rules handle checks
JSON Schema cannot express. The package is used both as a library
(`validateContentSet`) and as a CLI (`spinzy-content validate`). It runs on Node native
TypeScript type stripping and is tested with `node:test`. Details and alternatives:
[research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 6.0 (`strict`, `erasableSyntaxOnly`, `verbatimModuleSyntax`), Node 24 (`.nvmrc`); root `engines` raised to `>=22.18` for default type stripping (R13)

**Primary Dependencies**: `zod` ^4.6 (schema source, structural validation, JSON Schema
generation via `z.toJSONSchema`). No other runtime dependencies. Unicode handling uses the
built-in `Intl.Segmenter` (R8, R9).

**Storage**: N/A (content sets are JSON files `*.content-set.json`; generated artifacts are committed in `packages/content-model/schema/`)

**Testing**: `node:test` + `node:assert` run by `npm test --workspace @spinzy/content-model`. Tests use one invalid fixture per rule plus a manifest, valid fixtures (sample, third language), a rule-coverage meta-test, a generated-artifact freshness test, a library/CLI parity test, and a performance test.

**Target Platform**: Node ≥ 22.18 (developer machines, CI, agents). The library is pure TS with no Node-only APIs outside `cli/` and `scripts/`, so stages 004/009 can consume it in the app (Hermes `Intl.Segmenter` risk noted in R8).

**Project Type**: library + CLI (workspace package in the existing npm-workspaces monorepo)

**Performance Goals**: 5 000 tasks × 3 languages validated in < 5 s on GitHub Actions `ubuntu-latest` and developer machines (SC-006, validator call only); single pass, `Map` indexes (R18)

**Constraints**: Offline, no network APIs (lint ban, FR-034). Deterministic, byte-identical reports (SC-005). Non-interactive CLI with exit codes 0/1/2. English messages. No hand-copied lists in documentation (FR-038).

**Scale/Scope**: 4 element types, ~40 rule codes, 9 tags, 2 sample languages plus a third-language fixture. This is the foundation for 003 (template engine), 004/009 (game), 014/017 (panel, MCP).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How the plan satisfies it | Status |
|-----------|---------------------------|--------|
| I. Readability | Feature-first `src/` (`vocabulary/`, `contentSet/`, `templateTags/`, `validation/rules/`, `completeness/`, `reporting/`, `cli/`). Domain names (`validateContentSet`, `deriveMinimumPlayers`, `countVisibleCharacters`). Named constants (`contentLimits`, `GAME_MINIMUM_PLAYERS`, `SUPPORTED_SCHEMA_VERSION`). One rule per file. | ✅ |
| II. Simplicity / DRY / YAGNI | One runtime dependency (zod). The Zod schema is the single source, and JSON Schema, vocabulary and guide tables are generated from it. `node:test` + type stripping instead of Jest/build tooling. No Ajv, no database, no server. Revision history, publishing and the panel are deferred (014/017). | ✅ |
| III. Test-First | TDD per rule: each invalid fixture with its expected code and path is written before the rule. A meta-test enforces 100 % rule coverage (SC-002, SC-008). Parity, third-language, freshness and performance tests map to the SCs. | ✅ |
| IV. Offline-first / no account | Pure local validation. ESLint network-API ban extended to the package. No telemetry. | ✅ |
| V. Language as data | Languages are declared in the content set. Forbidden-word lists live in one data file keyed by language (`data/public-layer-forbidden-words.json`, outside `src/`); a missing list is only a warning. A third language needs data only (SC-004 test). All texts are per-language localizations, and there are no language-specific branches in rules. Correct tag inflection: v1 has no inflection tags (FR-028, owner decision §6), so every tag carries a catalog `placement` (`base-form` for name/group tags incl. `{wszyscy}` and `{sponsor}`, `agreement-neutral-number` for `{liczba_graczy}`/`{numer_rundy}`, `standalone` for `{timer:N}`); the guides give allowed and forbidden examples per placement (T068/T069, tested by T065), the sample follows them (T071) and the SC-007 agent check reviews tag positions (T081). | ✅ |
| VI. Neutral public layer | `public-layer.forbidden-word` checks pack/category names and descriptions (whole word). `referencesDrinking` plus `alternativeBody` keep drinking content out of the public layer. Sponsored tasks are explicitly marked with `sponsorship` and `{sponsor}` is restricted to them (FR-016). | ✅ |
| VII. Privacy and accessibility | The content format holds no player data. Player names exist only as tags. The guide mandates gender-neutral wording toward players (SC-007). Length limits keep cards readable at large font sizes. | ✅ |
| VIII. AI agent autonomy | Non-interactive CLI with JSON output and exit codes. Rule codes and messages are actionable without reading the schema (SC-003). Origin, provenance, verification status and revisions support automatic publication gates (FR-029/030). The guide is ready to become an MCP resource (017). Agent checks are in quickstart §8. | ✅ |
| Constraint: prototype is reference only | Icons, accents and sample task ideas are taken as values from `design/lib/game-data.ts` and rewritten gender-neutrally. No code is copied. | ✅ |
| Constraint: requirements source | Spec cites `docs/business_description.md` §2.2–2.4. Research decisions trace to FR/SC. | ✅ |
| Quality gates | Uses the existing `npm run verify`: format, lint, jscpd (package `src` added), typecheck, and tests (root `test` now runs all workspaces). No new CI step needed (R14). Agent review against the constitution happens during implementation. | ✅ |

**Gate result (before Phase 0)**: PASS — no violations.

**Re-check after Phase 1**: PASS. The data model, contracts and quickstart add no layers
or dependencies beyond those justified in research. The deviations from "simplest" are a
new package and committed generated artifacts, both justified in Complexity Tracking.

## Project Structure

### Documentation (this feature)

```text
specs/002-content-model/
├── plan.md                         # This file
├── research.md                     # Phase 0: R1–R18 decisions
├── data-model.md                   # Phase 1: entities, fields, states, completeness
├── quickstart.md                   # Phase 1: validation scenarios
├── contracts/
│   ├── content-set-format.md       # Document envelope, versioning, examples, tag grammar
│   ├── validation-rules.md         # Rule catalog (code, severity, trigger, requirement)
│   └── validator-interfaces.md     # Library API, report JSON, CLI, generator
├── checklists/requirements.md
├── evidence.md                     # Agent checks SC-003/SC-007 (written in T081)
└── tasks.md                        # Phase 2 (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
packages/content-model/
├── package.json                    # @spinzy/content-model, "type": "module", bin spinzy-content
├── tsconfig.json
├── src/
│   ├── index.ts                    # public API
│   ├── schemaVersion.ts            # SUPPORTED_SCHEMA_VERSION
│   ├── vocabulary/
│   │   ├── contentLimits.ts
│   │   ├── closedLists.ts          # access plans, intensities, icons, accents, statuses…
│   │   ├── tagCatalog.ts
│   │   └── publicLayerForbiddenWords.ts  # generic loader for data/public-layer-forbidden-words.json
│   ├── contentSet/
│   │   ├── contentSetSchema.ts     # Zod 4 schema (source of truth)
│   │   └── contentSetTypes.ts      # z.infer types
│   ├── templateTags/
│   │   ├── parseTemplateTags.ts
│   │   └── deriveMinimumPlayers.ts
│   ├── tasks/describeTask.ts
│   ├── validation/
│   │   ├── validateContentSet.ts   # phases: document → version → structure → semantic
│   │   ├── validationRuleCodes.ts
│   │   ├── countVisibleCharacters.ts
│   │   └── rules/*.ts              # one file per rule group
│   ├── completeness/computeLanguageCompleteness.ts
│   ├── reporting/formatValidationReportAsText.ts
│   └── cli/validateContentSetCommand.ts
├── data/public-layer-forbidden-words.json  # { "<lang>": [words…] }, data only
├── scripts/generateContentArtifacts.ts
├── schema/                         # generated, committed
│   ├── content-set.v1.schema.json
│   └── content-vocabulary.v1.json
├── docs/
│   ├── authoring-guide.en.md
│   ├── authoring-guide.pl.md
│   └── schema-versioning.md
├── examples/sample-content-set.json
└── tests/
    ├── *.test.ts
    └── fixtures/
        ├── invalid/<ruleCode>.content-set.json + manifest.json
        └── valid/third-language.content-set.json, …

# modified
package.json                        # test → all workspaces, content:validate, engines >=22.18
.jscpd.json                         # + packages/content-model/src
eslint.config.mjs                   # network-API ban extended to the package
```

**Structure Decision**: The package goes in `packages/content-model` in the existing npm
workspaces monorepo, as prepared by stage 001 (FR-027 there). The mobile app (004/009),
template engine (003) and panel/MCP (014/017) consume it as a workspace dependency without
moving code. Content data lives in JSON files, and the sample and fixtures are in the
package.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| New workspace package instead of code inside `apps/mobile` | The validator must run without the app (CLI, CI, agents, future panel/MCP) and must stay free of React Native. Stages 003/004/014/017 share it. | Putting it in `apps/mobile/src` would bind content tooling to Expo/Jest and force a later move. |
| Committed generated artifacts (JSON Schema, vocabulary, guide tables) with a freshness test | External tools and agents need a language-neutral schema (FR-001, FR-037) without running TS. FR-038 forbids hand-copied lists. | Generating on demand only would mean nothing is readable in the repo or by agents without a build. Hand-writing the JSON Schema would create two sources of truth that drift. |
