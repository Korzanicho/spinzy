# Evidence: stage 003 template engine

Recorded on 2026-12-14 on the `003-template-engine` branch (Node 26, macOS, Apple Silicon).

## SC-004 performance (Node proxy, T061)

`packages/template-engine/tests/resolvesSampleSetWithinBudget.test.ts` resolves every task text
of `packages/content-model/examples/sample-content-set.json` with sample players.

| Run                             | Texts | Total  | Median per card |
| ------------------------------- | ----- | ------ | --------------- |
| T061 first run                  | 34    | 6.4 ms | 0.018 ms        |
| T069 re-run (`npm test` engine) | 34    | 6.7 ms | 0.019 ms        |

Budget in the test: total < 1 s, median < 1 ms; observed headroom is ≈ 50× on the median.

### On-device hand-off

SC-004 (< 10 ms per card on a mid-low device in the running app) cannot be measured in this
stage: there is no game screen yet. Stage 005 acceptance measures card resolution in the running
app on a mid-low device and records it there. The engine already runs inside the app's
Jest/Babel toolchain (`apps/mobile/__tests__/templateEngineInApp.test.ts`) and does not depend
on `Intl.Segmenter` (`resolvesWithoutIntlSegmenter.test.ts`), so Hermes support is not expected to
change the result.

## SC-007 agent check (quickstart §6, T069)

Method: the 12 templates of `packages/template-engine/tests/fixtures/broken-templates.json` were
validated with `validateTaskTemplate`. A separate AI agent with no repository access received
only each template's text, its context and the returned `message` fields (no codes, no catalog,
no docs) and was asked to fix the templates in one attempt. Its answers were re-validated with
`validateTaskTemplate`.

| #   | Fixture                           | Agent fix                                        | Re-validation |
| --- | --------------------------------- | ------------------------------------------------ | ------------- |
| 0   | unknown tag                       | `{gracz_x}` → `{losowy_gracz}`                   | clean         |
| 1   | unclosed brace + malformed timer  | closed `{gracz}`, `{timer:abc}` → `{timer:30}`   | clean         |
| 2   | stray closing brace               | removed `}`                                      | clean         |
| 3   | `{gracz}` for audience everyone   | audience → `single`                              | clean         |
| 4   | timer in endText                  | removed the timer                                | clean         |
| 5   | sponsor outside sponsored task    | `isSponsored` → `true`                           | clean         |
| 6   | timer out of range (301)          | `{timer:300}`                                    | clean         |
| 7   | two timers                        | removed `{timer:60}`                             | clean         |
| 8   | timer in ongoing body             | removed the ongoing trait                        | clean         |
| 9   | second random without first       | `{losowy_gracz_2}` → `{losowy_gracz}`            | clean         |
| 10  | second random without first (end) | `{losowy_gracz_2}` → `{losowy_gracz}`            | clean         |
| 11  | four problems at once             | dropped unknown tag, `{timer:5}`, fixed the rest | clean         |

Result: **12 / 12 (100 %) fixed on the first try** (target ≥ 90 %).

Observation: the `tag.unknown` message says "use one of the catalog tags" without listing them;
the agent still guessed a valid tag from the other tags in the text, but the structured
`expected` field (catalog tag names) is what tools should show next to the message.
