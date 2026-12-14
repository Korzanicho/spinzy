# Contract: changes to `@spinzy/content-model` (002)

Scope is limited to what FR-012 and FR-016 require; the content-set format (`schemaVersion`
`1.0`) does not change shape. Rationale: [research.md](../research.md) R2–R4.

## New subpath export

`package.json` → `"exports": { ".": "./src/index.ts", "./template-tags": "./src/templateTags/index.ts" }`

`@spinzy/content-model/template-tags` re-exports, with **no zod import** in its module graph:
`tagCatalog`, `findTagDefinition`, `TemplateTagDefinition`, `parseTemplateTags`,
`ParsedTemplateTag`, `findTemplateTagIssues`, `TemplateContext`, `TemplateTagIssue`,
`TemplateIssueCode` (shared part), `findSecondRandomPlayerIssue`, `countDistinctPlayerTags`, `GAME_MINIMUM_PLAYERS`,
`contentLimits`, `taskAudiences`, `TaskAudience`, `LANGUAGE_CODE_PATTERN`. The root entry
keeps exporting everything it exports today, plus the new names.

A test asserts the subpath's module graph does not reach `zod`.

## Behaviour changes

| Area | Before | After |
|------|--------|-------|
| Catalog | `requiredPlayers: number` | `designatesPlayer: boolean` (generated vocabulary JSON and guide tables regenerated) |
| `deriveMinimumPlayers` | max of per-tag `requiredPlayers` | `max(GAME_MINIMUM_PLAYERS, max over localizations of countDistinctPlayerTags(body, alternativeBody, endText))` |
| New rule | — | `tag.second-random-player-without-first` (error, authoring + release), one issue per localization at the first `{losowy_gracz_2}`; implemented by the shared `findSecondRandomPlayerIssue(texts)` (not part of the per-text `findTemplateTagIssues`) |
| `parseTemplateTags` | grapheme scan | code-point scan; adds `sourceRange`, `normalizedText`; `{` + combining mark is now `tag.syntax` |
| `splitIntoVisibleCharacters` | requires `Intl.Segmenter` | falls back to code points when absent |
| `tagRules.ts` | owns per-text checks | adapter over `findTemplateTagIssues`; issue messages and positions unchanged |
| Sample set | `question-triangle.minimumPlayers = 3` | `4` |
| Docs | — | `docs/schema-versioning.md`: "pre-release corrections to 1.0" note; 002 `contracts/validation-rules.md` lists the new code |

All existing 002 tests keep passing except those asserting `requiredPlayers` or the old
minimum, which are updated to the new rule. Every existing invalid fixture keeps its code.
