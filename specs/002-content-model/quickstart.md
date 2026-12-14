# Quickstart: Content and localization model — validation guide

Runnable scenarios proving stage 002 works end-to-end. Formats and rules are defined in
[contracts/content-set-format.md](./contracts/content-set-format.md),
[contracts/validation-rules.md](./contracts/validation-rules.md),
[contracts/validator-interfaces.md](./contracts/validator-interfaces.md) and
[data-model.md](./data-model.md); this guide only says what to run and what to expect.

## Prerequisites

```bash
nvm use            # Node 24 from .nvmrc (≥ 22.18 required for type stripping)
npm ci
```

No accounts, network access or interactive steps are needed (constitution IV, VIII).

## 1. Quality gates

```bash
npm run verify
```

Expected: format, lint, jscpd, typecheck and all workspace tests (mobile Jest +
`@spinzy/content-model` `node --test`) pass.

## 2. Sample content set is valid (SC-001, SC-005)

```bash
npm run content:validate -- packages/content-model/examples/sample-content-set.json
npm run content:validate -- packages/content-model/examples/sample-content-set.json --format json
npm run content:validate -- packages/content-model/examples/sample-content-set.json --mode release
```

Expected: exit code `0`, `0 errors` in every mode, completeness table for `pl` and `en`.
The test `sampleContentSetCoverage` confirms the sample uses every task type (§2.2), every
catalog tag (§2.4) and both ongoing end conditions (§2.3). The test `libraryAndCliAgree`
confirms the JSON report equals `validateContentSet()` output byte-for-byte.

## 3. Every rule catches its fixture (SC-002, SC-008)

```bash
npm test --workspace @spinzy/content-model
```

Expected: `invalidFixtures` reports each fixture with exactly its expected rule code and
field path from `tests/fixtures/invalid/manifest.json`; `ruleCoverage` passes (every rule
code has an invalid fixture and a valid case). Spot check one fixture via the CLI:

```bash
npm run content:validate -- packages/content-model/tests/fixtures/invalid/timer.out-of-range.content-set.json
echo $?   # 1
```

## 4. Unsupported or broken documents

Run the CLI on `tests/fixtures/invalid/schema.unsupported-major-version.content-set.json`
and `document.unreadable.content-set.json`. Expected: exit `1`, a single issue each, no
further cascading errors. Running on a non-existent path: exit `2`, message on stderr.

## 5. Third language is data-only (SC-004)

The test `thirdLanguageIsDataOnly` validates `tests/fixtures/valid/third-language.content-set.json`
(sample + partial `de`). Expected: valid; `de` completeness below 100 %; only warnings
(`public-layer.word-list-missing` when `data/public-layer-forbidden-words.json` has no `de`
entry; adding that entry is a data-only change). Confirm no source changes are
needed: `git diff --stat packages/content-model/src` stays empty after adding the language.

## 6. Performance (SC-006)

The test `validatesLargeContentSetWithinBudget` generates 5 000 tasks × 3 languages in
memory and asserts that the `validateContentSet` call alone (generation excluded) takes
< 5 s on GitHub Actions `ubuntu-latest` and developer machines. It runs as part of step 3.

## 7. Generated artifacts are fresh (FR-038)

```bash
npm run generate --workspace @spinzy/content-model && git status --porcelain packages/content-model
```

Expected: no changes (schema JSON, vocabulary JSON and generated guide sections are already
up to date). The test `generatedArtifactsAreFresh` enforces this in CI.

## 8. Agent checks (constitution VIII)

- **SC-003**: give an agent only the JSON reports of every invalid fixture (not the schema
  or guide); it edits copies of the fixtures; re-validation must show ≥ 90 % of errors fixed
  in one attempt. Record the result in the stage evidence.
- **SC-007**: give an agent only `packages/content-model/docs/authoring-guide.en.md`; it
  writes 10 tasks into a copy of the sample; the copy validates with 0 errors and an agent
  review finds no gendered forms referring to players and no tag outside the position
  allowed by its `placement` (FR-028).
