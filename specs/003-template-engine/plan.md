# Implementation Plan: Template engine and tag validation

**Branch**: `003-template-engine` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/003-template-engine/spec.md`

## Summary

A pure, offline library that turns a task template (body, alternative body or ongoing-task
end text) into card text: player tags become names of distinct players (fair, injected
randomness), `{wszyscy}` and `{timer:N}` come from per-language data, numbers and sponsor
are inserted literally. It returns a person binding for follow-up texts and the timer
duration for the game. When a card cannot be rendered it returns a closed-list issue code
with details instead of text. Technical approach: a new workspace package
**`@spinzy/template-engine`** (`packages/template-engine`) built on a zod-free
`@spinzy/content-model/template-tags` subpath. The per-text tag checks and the new
minimum-players rule are moved into that shared module, so the 002 validator and the engine
use the same code (FR-016). The tag parser no longer needs `Intl.Segmenter` to render
(Hermes). Tests use `node:test` with a 100 % coverage gate and seeded statistical tests.
Details: [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 6.0 (`strict`, `erasableSyntaxOnly`, `verbatimModuleSyntax`), Node ≥ 22.18 (`.nvmrc` 24) with native type stripping — same as 002

**Primary Dependencies**: `@spinzy/content-model` (workspace, `./template-tags` subpath only). No third-party runtime dependencies (seeded PRNG is ~10 lines, R5).

**Storage**: N/A (stateless; language data is a committed JSON file `packages/template-engine/data/tag-language-data.json`)

**Testing**: `node:test` + `node:assert`; built-in coverage with `--test-coverage-branches=100` (and lines/functions) gate; seeded statistical tests (100 000 runs); parity test against `validateContentSet`; Jest smoke test in `apps/mobile` (FR-018)

**Target Platform**: Node ≥ 22.18 (CI, agents, future panel/MCP) and Hermes in the Expo app (005); no `Intl.Segmenter`/Node APIs on the rendering path (R2)

**Project Type**: library (workspace package in the npm-workspaces monorepo)

**Performance Goals**: < 10 ms per card on a mid-low device; whole sample set < 1 s (SC-004). Node budget in tests: median card < 1 ms (≥ 10× headroom as a proxy). The on-device measurement needs the running app and is handed off to stage 005 acceptance (recorded in `evidence.md`). Single left-to-right pass, O(text + players).

**Constraints**: Offline, no I/O, no logging of names (FR-018, FR-019); deterministic for equal inputs and seed (FR-011); no partial output (FR-014); English messages; content-set format stays `1.0` in shape (R4)

**Scale/Scope**: 9 tags, 14 issue codes, 2–20 players, texts ≤ 280 characters; consumers: 005/006 (game), 015/016/017 (panel, import, MCP)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | How the plan satisfies it | Status |
|-----------|---------------------------|--------|
| I. Readability | Feature-first `src/` (`resolution/`, `playability/`, `languageData/`, `randomness/`); domain names (`resolveTaskTemplate`, `PersonBinding`, `designatesPlayer`, `findTemplateTagIssues`); named constants (`TIMER_SECONDS_PLACEHOLDER`, sentence-start predicates). | ✅ |
| II. Simplicity / DRY / YAGNI | No new third-party dependency. Tag rules are shared code, not copied (R3). Catalog fact is one boolean (R4). Letter-case flag is derived, not stored (R6). No caching, no plugin system for tags. The one deviation (a new package) is in Complexity Tracking. | ✅ |
| III. Test-First | Each tag, issue code and edge case gets a failing test first (FR-020). 100 % coverage gate fails CI (SC-001). Seeded statistical, parity, third-language, performance and no-Segmenter tests map to SCs and R2. The 002 changes start from failing tests (new fixture, updated minimum-player tests). | ✅ |
| IV. Offline-first | Pure function library, no network/storage; ESLint offline rules extended to the package (R12). | ✅ |
| V. Language as data | `{wszyscy}` word and timer label are per-language data passed as input; default data in one JSON file; a third language is a data-only test (SC-006). No language branches in code; sentence-start rule is punctuation-generic (R7). Inflection is out of scope by the §6 decision (002 FR-028); tag placements remain guaranteed by 002 guides. | ✅ |
| VI. Neutral public layer | `{sponsor}` is only rendered for sponsored tasks (shared rule) and never defaulted (FR-014). No public-facing strings added. | ✅ |
| VII. Privacy and accessibility | Names are processed in memory only, never stored, logged or sent (FR-019, R12). Timer is rendered as readable text, not only as a countdown (screen readers). | ✅ |
| VIII. AI agent autonomy | Closed, stable issue codes with actionable English messages and positions; the same API serves panel/import/MCP; agent fix-rate check in quickstart §6 (SC-007). | ✅ |
| Constraint: requirements source | Spec cites business description §2.1–2.4, §3, §6 and roadmap stage 003; research decisions trace to FR/SC. | ✅ |
| Quality gates | Existing `npm run verify` covers the new package (workspace tests, typecheck, lint, jscpd path added). | ✅ |

**Gate result (before Phase 0)**: PASS.

**Re-check after Phase 1**: PASS. The design adds one package and a subpath export, both
justified below. The 002 tightening without a version bump is recorded in research R4 and
in `schema-versioning.md`; it is a pre-release correction, not a principle violation.

## Project Structure

### Documentation (this feature)

```text
specs/003-template-engine/
├── plan.md                          # This file
├── research.md                      # Phase 0: R1–R12
├── data-model.md                    # Phase 1: types and resolution flow
├── quickstart.md                    # Phase 1: validation scenarios
├── contracts/
│   ├── template-engine-api.md       # Engine API, guarantees, tag values, issue codes
│   └── content-model-changes.md     # Changes to @spinzy/content-model (002)
├── checklists/requirements.md
├── evidence.md                      # SC-007 agent check (written during implementation)
└── tasks.md                         # Phase 2 (/speckit-tasks — not created here)
```

### Source Code (repository root)

```text
packages/template-engine/
├── package.json                     # @spinzy/template-engine, "type": "module", dep @spinzy/content-model
├── tsconfig.json
├── data/tag-language-data.json      # { "pl": {...}, "en": {...} }
├── src/
│   ├── index.ts
│   ├── resolution/
│   │   ├── resolveTaskTemplate.ts   # orchestration: issues → binding → draws → render
│   │   ├── templateResolutionTypes.ts
│   │   ├── checkGameContext.ts      # game.invalid-context, binding.player-not-in-game, value/language data
│   │   ├── bindPlayers.ts           # gracz / nastepny_gracz / random draws, distinctness
│   │   ├── renderTemplateText.ts    # literal pass, tag values
│   │   └── sentenceStart.ts         # {wszyscy} casing predicate
│   ├── validation/validateTaskTemplate.ts
│   ├── playability/checkTemplatePlayability.ts
│   ├── languageData/findTagLanguageData.ts
│   └── randomness/createSeededRandomSource.ts
└── tests/
    ├── *.test.ts                    # see quickstart §5
    └── fixtures/broken-templates.json

packages/content-model/              # modified (contracts/content-model-changes.md)
├── package.json                     # + "./template-tags" export
├── src/templateTags/
│   ├── index.ts                     # zod-free subpath entry
│   ├── parseTemplateTags.ts         # code-point scan, sourceRange
│   ├── findTemplateTagIssues.ts     # shared per-text rules (moved from tagRules.ts)
│   ├── findSecondRandomPlayerIssue.ts # shared per-localization rule (new)
│   ├── countDistinctPlayerTags.ts
│   └── deriveMinimumPlayers.ts      # new rule
├── src/vocabulary/tagCatalog.ts     # designatesPlayer
├── src/validation/rules/tagRules.ts # adapter + tag.second-random-player-without-first
├── src/validation/validationRuleCodes.ts
├── src/validation/countVisibleCharacters.ts  # Segmenter fallback
├── schema/content-vocabulary.v1.json, docs/authoring-guide.*.md  # regenerated
├── docs/schema-versioning.md
├── examples/sample-content-set.json # question-triangle minimumPlayers 4
└── tests/…                          # updated + new fixture

apps/mobile/__tests__/templateEngineInApp.test.ts   # FR-018 smoke test
package.json / .jscpd.json / eslint.config.mjs      # jscpd path, offline + no-console rules
specs/002-content-model/contracts/validation-rules.md  # new rule code
```

**Structure Decision**: New package `packages/template-engine` next to
`packages/content-model` in the existing npm workspaces; it consumes the shared tag module
through `@spinzy/content-model/template-tags`. The app (005), panel (015), import (016) and
MCP (017) depend on it as a workspace package.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| New workspace package `@spinzy/template-engine` | Runtime engine for the app and tools, separate from the authoring validator; keeps zod/CLI out of the app bundle and gives the engine its own 100 % coverage gate (R1). | A module inside content-model would make the app import the validator root and require path-scoped coverage; code in `apps/mobile` is not reusable by panel/MCP (FR-018). |
| New subpath export `@spinzy/content-model/template-tags` | Lets the engine reuse the single source of tag rules without pulling zod (R1, R3). | Importing the package root bundles zod into the app; copying rules creates two sources (FR-016). |
