# Research: Content and localization model (002)

**Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md)

Every decision follows **Decision / Rationale / Alternatives considered**. All
"NEEDS CLARIFICATION" items from the plan's Technical Context are resolved here.

---

## R1. Where the schema, validator and data live

**Decision**: A new npm workspace package **`packages/content-model`** (`@spinzy/content-model`)
holding the schema source, the generated language-independent schema, the validator
(library + CLI), the sample content set, the invalid fixtures and the authoring guide.

**Rationale**:
- The root `package.json` already declares `packages/*` as workspaces and plan 001
  reserved `packages/` for shared logic (Complexity Tracking of 001).
- One package = one source of truth consumed by the app (004, 009), backend (011–012),
  import (016) and MCP (017) — FR-003, FR-038.
- Feature-first: the path itself says "content model" (principle I).

**Alternatives considered**:
- `apps/mobile/src/content` — couples the schema to the app; backend/MCP would import from
  an app workspace.
- Root `schema/` + `tools/` folders — splits one domain across several roots and has no
  package boundary for consumers.

## R2. Schema technology and the single source of truth

**Decision**: The schema is authored once in TypeScript with **Zod 4** (`zod@^4.6`), built
from the shared vocabulary constants (closed lists, limits, tag catalog). A generator script
emits the **language-independent JSON Schema (draft 2020-12)**
`packages/content-model/schema/content-set.v1.schema.json` and a vocabulary file
`schema/content-vocabulary.v1.json` (tag catalog, closed lists, limits). Both generated files
are committed; a test fails when they are stale.

**Rationale**:
- FR-003 needs a machine-readable, language-independent schema → JSON Schema is the
  de-facto standard (editors, Python/Go validators, LLM structured output).
- Zod gives runtime validation with inferred TypeScript types and **no runtime code
  generation** (`new Function`), so the same validator works in Node, browsers and later
  in React Native/Hermes without a precompilation step.
- `z.toJSONSchema()` is built into Zod 4 — no extra generator dependency.
- Committed + freshness-tested output keeps one source (FR-038) while letting non-TS
  consumers read a plain file.

**Alternatives considered**:
- **Hand-written JSON Schema + Ajv** (Ajv is already a dev dependency of `apps/mobile`):
  Ajv compiles validators with `new Function` (problematic on Hermes) unless the standalone
  code generator is used; TS types would need a second generator (`json-schema-to-ts`).
  Two generated artifacts instead of one.
- **TypeBox** — JSON Schema-first with TS types, but runtime validation of complex unions
  still relies on its compiler or Ajv; smaller ecosystem than Zod.
- **Hand-rolled validator only** — no machine-readable schema for other languages (fails
  FR-003) and much more code (principle II).

**Dependency justification (principle II)**: `zod` replaces a hand-written structural
validator and a separate JSON Schema generator; the platform offers neither.

## R3. Document format

**Decision**: A content set is a single **UTF-8 JSON** document
(`*.content-set.json`), optionally carrying `"$schema"` pointing at the generated schema for
editor completion.

**Rationale**: JSON is natively parsed everywhere (app bundle, backend, MCP), needs no
dependency and is what JSON Schema validates. Agents produce JSON reliably.

**Alternatives considered**: YAML (friendlier for humans, but needs a parser dependency and
has ambiguous scalars); CSV/XLSX belong to stage 016 and will map onto this canonical format.

## R4. Validation pipeline — all problems in one pass without cascades

**Decision**: Four ordered phases, each producing `ValidationIssue`s:

1. **Document gate** — input must be a JSON object with a `schemaVersion` string. Otherwise
   a single `document.not-a-content-set` error and stop (edge case "corrupt file").
   The CLI reports unparsable JSON as `document.unreadable` with line/column.
2. **Version gate** — `schemaVersion` parsed as `major.minor`. Different major → one
   `schema.unsupported-major-version` error and stop (FR-002). Same major but a minor
   newer than the validator → one `schema.unsupported-minor-version` error and stop
   (the older validator cannot know the newer optional fields, so reporting them as
   "unknown field" would mislead).
3. **Structure** — the root envelope is validated first, then **each pack, category and
   task is validated independently** with its own Zod schema. Zod issues are mapped to
   stable rule codes (`structure.unknown-field`, `structure.missing-field`,
   `structure.invalid-type`, `structure.invalid-value`) with JSON Pointer paths.
4. **Semantics** — cross-field and cross-element rules run on every structurally valid
   element. Identifiers of structurally invalid elements are still registered (when the
   `id` is a string) so they do not trigger false "broken reference" errors.

**Rationale**: Satisfies FR-031 ("all problems at once") while preventing one broken element
from hiding others or cascading into unrelated errors.

**Alternatives considered**: One monolithic Zod schema with `superRefine` — fails fast at
the first broken element subtree and mixes structure with cross-element rules; harder to
attach element IDs to issues.

## R5. Template tag parsing

**Decision**: A small dedicated tokenizer (`parseTemplateTags`) recognizes
`{name}` and `{name:parameter}` where `name` matches `[a-z][a-z0-9_]*`. Any `{` without a
matching `}` on the same tag, any stray `}`, an empty tag or a malformed parameter
(`{timer:abc}`) produces `tag.syntax` with the **visible-character offset** of the problem.
Literal braces are not allowed in content (no escaping in v1 — YAGNI).
Tags are compared across localizations as a **set of `name[:parameter]`** values (order and
repetition ignored, FR-026).

**Rationale**: The grammar is tiny; a regex-plus-scan tokenizer is simpler and gives exact
positions. Rendering tags into game text stays in stage 003 (FR-027).

**Alternatives considered**: A templating library (Mustache/ICU MessageFormat) — different
syntax than the business spec's `{gracz}` tags and pulls in plural/gender features explicitly
excluded by FR-028.

## R6. Tag catalog semantics

**Decision**: The catalog (single source, `tagCatalog.ts`) defines for each tag: parameters,
description (EN + PL for the guide), **players it requires**, allowed **audiences**, allowed
**task traits**, allowed **text fields** and **placement** (FR-028).

| Tag | Parameter | Required players | Allowed audiences | Placement | Other constraints |
|-----|-----------|------------------|-------------------|-----------|-------------------|
| `{gracz}` | — | 1 | `single` | `base-form` | — |
| `{losowy_gracz}` | — | 2 | `single`, `everyone` | `base-form` | — |
| `{losowy_gracz_2}` | — | 3 | `single`, `everyone` | `base-form` | — |
| `{nastepny_gracz}` | — | 2 | `single`, `everyone` | `base-form` | — |
| `{wszyscy}` | — | 1 | `single`, `everyone` | `base-form` | — |
| `{timer:N}` | integer seconds 5–300 | 1 | `single`, `everyone` | `standalone` | not in ongoing tasks; only in `body`/`alternativeBody`, never in `endText`; at most one per text |
| `{liczba_graczy}` | — | 1 | `single`, `everyone` | `agreement-neutral-number` | — |
| `{numer_rundy}` | — | 1 | `single`, `everyone` | `agreement-neutral-number` | — |
| `{sponsor}` | — | 1 | `single`, `everyone` | `base-form` | only in sponsored tasks |

Game minimum is **2 players** (`GAME_MINIMUM_PLAYERS`, app 001 / prototype), so the derived
minimum for a task is `max(2, required players of every tag in all its texts)`
(FR-019): `{losowy_gracz_2}` → 3. In an "everyone" task, `{losowy_gracz}` means any random
player (no "other than `{gracz}`" exclusion), so its requirement stays 2 for simplicity.

**Rationale**: The spec only forbids `{gracz}` in "everyone" tasks and `{sponsor}` outside
sponsored ones; everything else is allowed. Keeping context rules in the catalog (data)
means the validator, the guide tables and the generated vocabulary file share one source
(FR-025, FR-038).

**Placement (constitution V)**: v1 has no inflection tags, so every tag is restricted to
positions where its inserted text needs no inflection or agreement. `placement` is catalog
data rendered into the guide's tag table; each value has guide examples (allowed and
forbidden) in every guide language. It is not validated mechanically: detecting a
grammatical position would need per-language grammar rules, which the constitution's
"language as data" principle and YAGNI exclude. The sample review (T071) and the SC-007
agent check enforce it.

## R7. Task traits — explicit vs derived

**Decision**:
- **Ongoing** and **sponsored** are explicit objects on the task (`ongoing`,
  `sponsorship`); their presence is the flag and they carry the required parameters
  (end condition, sponsor name). This makes impossible states unrepresentable.
- **Timed** is **derived** from the `{timer:N}` tag (FR-014: the tag must exist and is the
  single place where the duration lives). The library exposes `describeTask(task, category, pack)` →
  `{ audience, isTimed, timerSeconds, isOngoing, isSponsored, minimumPlayers, … }` so
  consumers never parse text to filter tasks.
- **Minimum players** — derived; an optional explicit `minimumPlayers` may only raise it
  (`task.minimum-players-below-derived` otherwise).

**Rationale**: A separate `hasTimer` boolean would duplicate the tag (principle II) and
add a whole class of "flag and tag disagree" errors. Acceptance US1-3 asks that the time is
readable *without interpreting free text* — the structured tag satisfies that.

**Alternatives considered**: `kind: 'single' | 'ongoing' | 'everyone' | 'timer' | 'sponsored'`
enum (as in the prototype) — cannot express combinations (e.g. sponsored + timer, ongoing for
everyone) required by FR-013.

## R8. Counting visible characters and text normalization

**Decision**: Text length = number of **extended grapheme clusters** via
`Intl.Segmenter(undefined, { granularity: 'grapheme' })` after **NFC** normalization.
Positions in `tag.syntax` issues use the same unit. Blank = empty after trimming Unicode
whitespace.

**Rationale**: Matches the spec (diacritics and emoji count as one character).
`Intl.Segmenter` is built into Node ≥ 16 and all modern browsers.

**Risk noted**: Hermes' `Intl.Segmenter` support is not guaranteed. The app (004/009) only
consumes pre-validated content and needs types + `describeTask`, which do not count
characters. If on-device validation is ever needed (013), `countVisibleCharacters` is the
single function to swap.

## R9. Forbidden public-layer words (FR-011)

**Decision**: One data file for all languages,
`packages/content-model/data/public-layer-forbidden-words.json`
(`{ "pl": [...], "en": [...] }` keyed by language code, all inflected forms listed
explicitly), outside `src/` and loaded generically by
`src/vocabulary/publicLayerForbiddenWords.ts` (no per-language code, so adding a list is a
data-only change).
Pack and category `name`/`description` are split into words with
`Intl.Segmenter(<language>, { granularity: 'word' })`, lower-cased with
`toLocaleLowerCase(<language>)`, and compared for **exact whole-word** equality.
A declared language without a word list produces the warning
`public-layer.word-list-missing` (adding a language stays data-only, FR-024).

**Rationale**: Exactly the clarified behaviour (whole words, case-insensitive, all forms
listed). Word lists are data, not code.

**Alternatives considered**: Stemming/substring matching — rejected in clarification (false
positives such as Polish "piwonia" for "piwo").

## R10. Identifiers, revisions, retired elements

**Decision**:
- ID pattern `^[a-z0-9]+(?:-[a-z0-9]+)*$`, length 3–64, unique **per element type** within
  a set (`identifier.duplicate`). Cross-set uniqueness belongs to the publication gate
  (013–018) — out of scope.
- Retired elements stay in the set with status `retired` (tombstones), so reusing a retired
  ID is caught by the same duplicate rule; the message names the retired element
  (FR-006).
- `revision`: integer ≥ 1. The validator cannot know the previous revision, so
  "increment on change" is a contract for writers (panel, import, MCP), documented in the
  guide; history and rollback stay in 012/015.

## R11. Validation modes (FR-030)

**Decision**: `mode: 'authoring'` (default) and `mode: 'release'`. Release mode adds the
error `release.published-references-unpublished` (published task → unpublished/retired
category, published category → unpublished/retired pack). Warnings never change the exit
code.

**Rationale**: Built-in content (009) and remote publication (013) need a stricter gate;
drafts must stay valid while authoring.

## R12. Report format and CLI

**Decision**:
- `validateContentSet(document, options)` returns a plain-object `ValidationReport`
  (`isValid`, counts, `issues[]`, `languageCompleteness[]`), deterministic ordering
  (element type → element ID → language → field path → rule code).
- `formatValidationReportAsText(report)` renders human text grouped by element.
- CLI `spinzy-content validate <file> [--mode authoring|release] [--format text|json]`
  — non-interactive; exit codes `0` no errors (warnings allowed), `1` validation errors,
  `2` usage or I/O error. JSON output goes to stdout only.
- Messages are English (code language), self-contained: each issue states what is wrong,
  where, and the expected value, so an agent can fix it without reading the schema
  (SC-003).

Contracts: [contracts/validator-interfaces.md](./contracts/validator-interfaces.md).

## R13. Test runner and TypeScript execution

**Decision**: **`node:test`** + **Node native TypeScript type stripping**
(Node 24 from `.nvmrc`; root `engines` raised from `>=22.13` to `>=22.18`, the first 22.x
release with type stripping enabled by default). The package is `"type": "module"`,
imports use explicit `.ts` extensions, `tsconfig` sets `erasableSyntaxOnly`,
`allowImportingTsExtensions`, `noEmit`, `verbatimModuleSyntax`. The CLI runs directly as
`node src/cli/validateContentSetCommand.ts` — no build step.

**Rationale**: Zero new test/build dependencies (principle II); the package is pure logic
with no React Native code, so `jest-expo` is unnecessary. Same runtime for tests, CLI and
the generator script.

**Alternatives considered**: Jest (+ `ts-jest` or Babel) — extra transform configuration for
a pure-Node package; Vitest — new dependency with no benefit here; `tsc` build to `dist/` —
extra build artifacts and CI step.

**Integration note for 004/009**: Metro resolves explicit `.ts` imports; `apps/mobile`
`tsconfig` will need `allowImportingTsExtensions` (it already uses `noEmit`). Verified in
those stages, not here (YAGNI).

## R14. Repository integration

**Decision**:
- Root `test` script → `npm test --workspaces --if-present` (runs app Jest and package
  `node --test`); `typecheck` already iterates workspaces.
- `.jscpd.json` `path` += `packages/content-model/src`.
- ESLint: the existing `**/*.ts` config covers the package; the **network-API ban** is
  extended to `packages/content-model/src/**` (FR-034 offline). `i18next/no-literal-string`
  does not apply (no UI).
- Root convenience script `content:validate` →
  `npm run validate --workspace @spinzy/content-model --`.
- CI `quality` job needs no new step: `npm test` and `typecheck` cover it; the generated
  artifacts freshness test runs inside `npm test`.

## R15. Lengths of pack and category texts (not fixed by the spec)

**Decision** (defaults, adjustable as a minor schema change like the task limits):
pack name ≤ 32, pack description ≤ 160, category name ≤ 24, category description ≤ 60
visible characters. Task limits as in FR-021 (title 40, body 280, end text 160;
alternative body shares the body limit).

**Rationale**: Prototype category names/descriptions fit easily (longest ≈ 25); limits keep
wheel and card layouts predictable. All limits live in `contentLimits.ts` (FR-021, FR-038).

## R16. Category icons and accents

**Decision**: Closed lists copied as values from the prototype
(`design/lib/game-data.ts`): icons `sparkles`, `smile`, `flame`, `heart`, `camera`,
`party`; accents `pink`, `blue`, `lime`. Extending a list is a minor schema change.

## R17. Authoring guide and generated documentation sections

**Decision**: `packages/content-model/docs/authoring-guide.en.md` and
`authoring-guide.pl.md` (FR-037) plus `docs/schema-versioning.md`. Tables listing tags,
limits and closed lists sit between `<!-- generated:<section> -->` markers and are rewritten
by the same generator script (`npm run generate --workspace @spinzy/content-model`); the
freshness test covers them (FR-038 "no hand-copied lists"). The guide becomes an MCP resource
in stage 017 unchanged.

## R18. Performance (SC-006)

**Decision**: Single pass per element, `Map` indexes for IDs, tag parsing once per text
(cached per localization). Budget: 5 000 tasks × 3 languages < 5 s; a test generates such a
set in memory and asserts the time of the `validateContentSet` call only (generation
excluded) with generous headroom (< 5 s on GitHub Actions `ubuntu-latest`).
