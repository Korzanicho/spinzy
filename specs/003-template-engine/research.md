# Research: Template engine and tag validation

**Feature**: `003-template-engine` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

Each decision lists what was chosen, why, and the alternatives that were rejected. All
"NEEDS CLARIFICATION" items from the Technical Context are resolved here.

## R1. Where the engine lives

**Decision**: A new workspace package **`@spinzy/template-engine`**
(`packages/template-engine`) that depends on `@spinzy/content-model` through a new,
zod-free subpath export `@spinzy/content-model/template-tags`.

**Rationale**: The engine is runtime game logic (rendering a card), while
`@spinzy/content-model` is the content format and its authoring validator (zod schema, CLI,
generated artifacts). The mobile app (005), panel (015), import (016) and MCP (017) need the
engine; only authoring tools need the validator. A separate package keeps the app bundle
free of zod and the Node CLI, and gives the engine its own 100 % branch-coverage gate
(SC-001) without imposing it on the whole content-model package. The tag rules themselves
stay in content-model (R3), so there is still one source of truth (FR-016).

**Alternatives considered**:
- *Module inside `packages/content-model/src/templateEngine/`*: fewer packages, but the app
  would import the package root (zod schemas, validator) and the coverage gate would have
  to be scoped by path. Rejected for bundle and responsibility reasons.
- *Code inside `apps/mobile/src`*: panel/import/MCP could not reuse it without moving code;
  binds the engine to Jest/Expo (FR-018). Rejected.

## R2. Running without `Intl.Segmenter` (Hermes)

**Decision**: `parseTemplateTags` scans the NFC-normalized text **by code point** for the
ASCII characters `{` and `}`, and returns for each tag both the existing `textPosition`
(index in visible characters, unchanged contract from 002) and a new `sourceRange`
(`start`/`end` UTF-16 offsets in the NFC text). Visible-character positions are computed by
`splitIntoVisibleCharacters`, which falls back to code points when `Intl.Segmenter` is not
available. The engine builds its output from `sourceRange` only, so text rendering never
depends on `Intl.Segmenter`.

**Rationale**: 002 R8 already flagged that Hermes does not guarantee `Intl.Segmenter`;
Hermes' Intl support is platform-projected and varies by device. The engine runs on Hermes
(005), so a hard dependency would crash or diverge on some phones. Braces are single ASCII
code points, so scanning code points finds exactly the same tags in every realistic text.
Positions are only used in issue reports, which on Node/CI always have `Intl.Segmenter`, so
reports stay byte-identical to 002.

**Behavioural change (accepted)**: a brace followed by a combining mark (e.g. `{` + U+0301)
was previously one grapheme and therefore *not* a brace; it is now reported as `tag.syntax`.
This is stricter, matches "braces are allowed only in tags" (002), and gets a regression test.

**Alternatives considered**:
- *Polyfill `Intl.Segmenter` in the app* (`@formatjs/intl-segmenter` or a native Intl
  module): a new dependency and bundle weight for a function the renderer does not need.
- *Keep grapheme scanning and require Segmenter*: unsafe on Hermes.

## R3. One source of tag rules (FR-012, FR-015, FR-016)

**Decision**: Extract the per-text tag checks that now live in
`content-model/src/validation/rules/tagRules.ts` into a pure function
`findTemplateTagIssues(text, templateContext)` in `content-model/src/templateTags/`, plus
`findSecondRandomPlayerIssue(texts)` for the only cross-text rule (R4), so per-text checks
and the per-localization check stay separate and both callers judge the same scope. It
returns `TemplateTagIssue[]` (code, position, tag name, expected/actual, message without
location prefix). `tagRules.ts` becomes a thin adapter that adds the JSON path and
language; the engine's `validateTaskTemplate` and `resolveTaskTemplate` call the same
function. `deriveMinimumPlayers` is reimplemented on top of a shared
`countDistinctPlayerTags(texts)` helper used by the engine's playability check.

**Rationale**: FR-016 forbids contradictory assessments. Sharing code (not copying rules)
makes divergence impossible; SC-005 adds a test that compares both on the whole sample set.

**Alternatives considered**: duplicate the checks in the engine with a parity test only
(two sources that can drift; violates principle II).

## R4. Minimum players rule (FR-012) and the new consistency rule

**Decision**:
- Replace the catalog field `requiredPlayers: number` with `designatesPlayer: boolean`
  (`true` for `gracz`, `losowy_gracz`, `losowy_gracz_2`, `nastepny_gracz`).
- `deriveMinimumPlayers(task) = max(GAME_MINIMUM_PLAYERS, max over localizations of the
  number of distinct player-designating tags in the union of body, alternativeBody and
  endText of that localization)`. The union is used because one person binding is shared
  by all texts of a task (FR-009).
- New validator rule `tag.second-random-player-without-first` (error): a localization uses
  `{losowy_gracz_2}` in any template text but `{losowy_gracz}` in none. Checked over the
  same union, so an end text may refer to a person bound by the body.
- Regenerate `schema/content-vocabulary.v1.json` and guide tables; update
  `contracts/validation-rules.md` of 002 and the sample (`question-triangle` uses four
  player tags, so its `minimumPlayers` becomes 4).

**Rationale**: Spec clarification and FR-012. A boolean is the minimal catalog fact; the
number of players follows from counting.

**Schema version**: stays `1.0`. Strictly, both changes tighten validation (a "major"
change per `schema-versioning.md`), but no content set has been published (stage 012/014
not built) and the only existing set is the in-repo sample, which is updated in the same
change. The decision and its reason are recorded in `schema-versioning.md` ("pre-release
corrections to 1.0"). After the first publication, such changes require a major bump.

**Alternatives considered**: bump to 2.0 (migration overhead with zero real content);
keep `requiredPlayers` and add a second field (two facts encoding one rule).

## R5. Injected randomness and determinism (FR-005, FR-011)

**Decision**: `RandomSource = () => number` returning a float in `[0, 1)` (same contract as
`Math.random`). Selection: `candidates[Math.floor(random() * candidates.length)]`, with
candidates in player-list order after removing already-bound players. Draw order is fixed:
`losowy_gracz` then `losowy_gracz_2`, exactly one draw per unbound random tag, no draw when
nothing is random. The package exports `createSeededRandomSource(seed: number)`
(mulberry32, 32-bit state) for previews and tests. A value outside `[0, 1)` or `NaN` throws
`RangeError` (programming error, not a content problem).

**Rationale**: Injection gives repeatability (scenario US1-5) and lets the game own fairness
across cards (005). Removing bound players before drawing gives uniform choice among the
eligible players (SC-003) without rejection loops. mulberry32 is ~10 lines, fast and
adequate for non-cryptographic uniformity.

**Alternatives considered**: seed-only API (forces one PRNG on the game); a PRNG library
(dependency for 10 lines); `crypto.getRandomValues` (not deterministic).

## R6. Language data for `{wszyscy}` and `{timer:N}` (FR-006, FR-007, FR-017)

**Decision**: The engine receives `TagLanguageData` as **input**
(`{ languageCode, everyoneWord, timerLabel }`, `timerLabel` contains the placeholder
`{seconds}`, e.g. `"{seconds} s"`). The package ships default data for `pl` and `en` in
`packages/template-engine/data/tag-language-data.json` (keyed by language code, loaded by
one generic function `findTagLanguageData(languageCode)`). Upper-casing at sentence start
uses `toLocaleUpperCase(languageCode)` on the first code point; scripts without letter case
are unchanged by that call, so no separate "has letter case" flag is stored.

**Rationale**: Principle V and SC-006 — a new language is one JSON entry, zero engine files.
Accepting the data as input means the same engine works when such data later arrives with
remote content (008/012) without changing the engine. The spec assumption "the only change
in 002 is the minimum-players rule" rules out adding fields to the content-set schema now.

**Alternatives considered**:
- *Field on `languages[]` in the content set*: right long-term home for remote languages,
  but changes the 002 schema outside this stage's scope; can be added later and passed to
  the same input.
- *`Intl.NumberFormat` unit `second`*: CLDR data, but Hermes Intl coverage is uncertain
  (R2) and FR-007 requires the label to come from language data.
- *Explicit `hasLetterCase` flag*: redundant with `toLocaleUpperCase` behaviour.

## R7. Sentence start for `{wszyscy}` (FR-006)

**Decision**: Decided on the **already rendered output** to the left of the tag: sentence
start ⇔ the output so far matches `/^\s*$/u` or `/[.!?]\s+$/u`.

**Rationale**: Matches the clarification literally, including when the previous token was
another tag (e.g. `{gracz}. {wszyscy}` or a sponsor name ending with `!`). One regex pair,
no language-specific punctuation table (v1 languages use `.!?`; adding e.g. `¿`/`。` is a
future data question, noted for 008).

**Alternatives considered**: deciding on the raw template (wrong when a tag precedes);
language-specific sentence segmentation via `Intl.Segmenter` (unavailable on Hermes, R2).

## R8. Result shape and issue codes (FR-013, FR-014, FR-015)

**Decision**: Discriminated union `{ kind: 'resolved', … } | { kind: 'unresolvable',
issues }`. Never throws for content or game-state problems. All problems are collected
before returning in two phases: all template issues; only if there are none, all context
issues (a broken template cannot be judged against game data); no partial text on failure.
Issue codes reuse the 002 codes for the same meaning (`tag.syntax`, `tag.unknown`,
`tag.not-allowed-for-audience`, `tag.not-allowed-in-field`,
`tag.sponsor-outside-sponsored-task`, `timer.out-of-range`, `timer.multiple`,
`timer.in-ongoing-task`, `tag.second-random-player-without-first`) and add runtime-only
codes: `game.not-enough-players`, `game.invalid-context`, `tag.value-missing`,
`language.tag-data-missing`, `binding.player-not-in-game`. Messages are English, actionable,
and include the tag and position (consistent with 002, readable by humans and agents).
Full list: [contracts/template-engine-api.md](./contracts/template-engine-api.md).

**Rationale**: Same code for the same problem in validator and engine (FR-016); a closed
list typed as a union makes exhaustiveness checkable (SC-001).

## R9. Literal insertion (FR-010)

**Decision**: Render in one left-to-right pass: copy literal slices of the template between
`sourceRange`s and append values; values are never parsed. Names may contain braces, emoji
or RTL text and are inserted unchanged (no NFC on values).

**Alternatives considered**: repeated `String.replace` per tag — re-scans inserted names
and breaks on names like `{gracz}`.

## R10. Players and binding semantics (FR-002, FR-004, FR-009)

**Decision**:
- Players are `{ id, name }`; identity is `id` (duplicate names allowed, duplicate ids →
  `game.invalid-context`). Player count is the list length (no separate count input, so it
  cannot disagree).
- Anchor for `{nastepny_gracz}`: bound `gracz` if present, else `drawnPlayerId` (single) or
  `currentTurnPlayerId` (everyone). Next = `(index + 1) % players.length`.
- `PersonBinding` maps player-designating tag names to player ids. With a given binding,
  bound tags reuse their ids (error `binding.player-not-in-game` if missing from players);
  unbound tags are resolved as in a fresh resolution, excluding all bound players. The
  returned binding is the given binding merged with new entries, so body → endText chains
  work.
- `drawnPlayerId` is required only when the template uses `{gracz}`/`{nastepny_gracz}` in a
  single task and the binding does not cover them; `currentTurnPlayerId` likewise for
  everyone tasks. Missing or unknown ids → `game.invalid-context`.
- `roundNumber` must be an integer ≥ 1; players ≥ 1 and ≥ derived minimum (else
  `game.not-enough-players` with `expected` = minimum and `actual` = player count).

## R11. Testing and coverage (FR-020, SC-001–SC-005)

**Decision**: `node:test` with native type stripping (as in 002). The package `test` script
runs with `--experimental-test-coverage --test-coverage-include=src/** 
--test-coverage-branches=100 --test-coverage-lines=100 --test-coverage-functions=100`, so
missing coverage fails CI. Statistical tests use `createSeededRandomSource` with fixed seeds
(100 000 resolutions; SC-002/SC-003), so they are deterministic and not flaky. A parity
test (SC-005) runs `validateTaskTemplate` and `validateContentSet` over every task text of
the sample set. A performance test asserts all sample tasks resolve in < 1 s and the median
card in < 1 ms on Node (an order of magnitude below the 10 ms device budget, SC-004); the
on-device check happens in 005. A third-language test (SC-006) adds a `de` entry to a copy of
the language data in the test only. An app smoke test in `apps/mobile/__tests__` imports the
engine through Jest/Babel to prove FR-018.

**Alternatives considered**: `c8` (extra dependency; Node's built-in coverage suffices);
Jest in the package (heavier, inconsistent with 002).

## R12. Privacy (FR-019)

**Decision**: The engine is stateless (no module-level caches of inputs), performs no I/O
and no logging; names appear only in the returned text. The ESLint network-API ban
(`OFFLINE_SOURCE_FILES` in `eslint.config.mjs`) is extended to
`packages/template-engine/src`, and `no-console` is enabled for those files.
