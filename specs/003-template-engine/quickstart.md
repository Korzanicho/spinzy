# Quickstart: validating the template engine

Runnable checks proving stage 003 works end-to-end. API details:
[contracts/template-engine-api.md](./contracts/template-engine-api.md); 002 changes:
[contracts/content-model-changes.md](./contracts/content-model-changes.md).

## Prerequisites

- Node ≥ 22.18 (`.nvmrc`: 24), dependencies installed: `npm ci`
- Branch `003-template-engine`

## 1. Full quality gate

```bash
npm run verify
```

Expected: format, lint (incl. offline/no-console rules for the engine), jscpd (engine `src`
included), typecheck and all workspace tests pass.

## 2. Engine tests with the coverage gate (SC-001)

```bash
npm test --workspace @spinzy/template-engine
```

Expected: all tests pass; Node's coverage report shows 100 % lines, branches and functions
for `packages/template-engine/src/**`, otherwise the command exits non-zero. Test names read
as requirements (e.g. "replaces {nastepny_gracz} with the first player after the last one").

## 3. Content-model regression (FR-012, FR-016)

```bash
npm test --workspace @spinzy/content-model
npm run content:validate -- packages/content-model/examples/sample-content-set.json
```

Expected: all tests pass; sample set valid. A fixture
`tag.second-random-player-without-first.content-set.json` fails with exactly that code.
Generated artifacts are fresh (freshness test).

## 4. Manual resolution smoke check

```bash
node --input-type=module -e "
import { resolveTaskTemplate, createSeededRandomSource, findTagLanguageData } from './packages/template-engine/src/index.ts';
const players = ['Ania','Bartek','Celina','Darek'].map((name, i) => ({ id: 'p' + i, name }));
const run = (text, extra = {}) => console.log(JSON.stringify(resolveTaskTemplate({
  template: { text, languageCode: 'pl', context: { audience: 'single', field: 'body', isSponsored: false, isOngoing: false } },
  languageData: findTagLanguageData('pl'),
  game: { players, drawnPlayerId: 'p1', roundNumber: 7 },
  randomSource: createSeededRandomSource(1), ...extra })));
run('{gracz} i {losowy_gracz}: komplementujcie się nawzajem. {timer:30}');
run('{nastepny_gracz} i {gracz}. {wszyscy} piją. Runda {numer_rundy}, graczy {liczba_graczy}.');
run('{gracz_x} i {gracz');
"
```

Expected:
1. `resolved`, text starts with `Bartek i ` + another name + `: komplementujcie się
   nawzajem.`, ends with `30 s`, `timerSeconds: 30`.
2. `resolved`: `Celina i Bartek. Wszyscy piją. Runda 7, graczy 4.`
3. `unresolvable` with `tag.unknown` (position 0) and `tag.syntax` (position 12).

## 5. Acceptance scenarios mapping

| Spec scenario | Test file (in `packages/template-engine/tests/`) |
|---------------|------------------------------------------------|
| US1 1–6 | `resolvePlayerTags.test.ts`, `randomPlayerDistribution.test.ts` |
| US2 1–5 | `resolveGroupAndValueTags.test.ts`, `thirdLanguageIsDataOnly.test.ts` |
| US3 1–5, edge cases | `unresolvableTemplates.test.ts`, `checkTemplatePlayability.test.ts` |
| US4 1–3 | `personBinding.test.ts` |
| US5 1–2 | `validateTaskTemplate.test.ts`, `engineAndValidatorAgree.test.ts` |
| SC-002/003 | `randomPlayerDistribution.test.ts` (100 000 seeded resolutions, 2–20 players) |
| SC-004 | `resolvesSampleSetWithinBudget.test.ts` (Node proxy); on-device < 10 ms measured in stage 005 (hand-off in tasks.md) |
| SC-005 | `engineAndValidatorAgree.test.ts` |
| SC-006 | `thirdLanguageIsDataOnly.test.ts` |
| FR-018 (app) | `apps/mobile/__tests__/templateEngineInApp.test.ts` (`npm test --workspace @spinzy/mobile`) |
| R2 (Hermes) | `resolvesWithoutIntlSegmenter.test.ts` (deletes `Intl.Segmenter` in a child process) |

## 6. Agent check (SC-007)

Give an AI agent only the `message` fields returned by `validateTaskTemplate` for the broken
templates in `packages/template-engine/tests/fixtures/broken-templates.json` and ask it to
fix them; re-validate. Expected: ≥ 90 % fixed on the first try. Record the run in
`specs/003-template-engine/evidence.md`.
