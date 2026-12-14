# Contract: Validator interfaces — library, CLI, report

Package: `@spinzy/content-model` (`packages/content-model`). Offline, deterministic, no
interactive prompts (FR-032, FR-034). Rule codes:
[validation-rules.md](./validation-rules.md).

## Library API (entry `src/index.ts`)

```ts
type ValidationMode = 'authoring' | 'release';

function validateContentSet(
  document: unknown,
  options?: { mode?: ValidationMode },
): ValidationReport;

function formatValidationReportAsText(report: ValidationReport): string;

function computeLanguageCompleteness(contentSet: ContentSet): LanguageCompleteness[];

function describeTask(task: Task, category: Category, pack: Pack): TaskDescription;

function parseTemplateTags(text: string): TemplateTagParseResult;

const SUPPORTED_SCHEMA_VERSION: { major: 1; minor: 0 };
const tagCatalog: readonly TemplateTagDefinition[];
const contentLimits: ContentLimits;
// plus closed lists: accessPlans, taskIntensities, categoryIcons, categoryAccents,
// workflowStatuses, originKinds, provenanceKinds, verificationStatuses, taskAudiences
// and inferred types: ContentSet, Pack, Category, Task, TaskLocalization, …
```

Guarantees:
- `validateContentSet` never throws for any JSON-compatible input; programming errors
  surface as thrown exceptions only for non-JSON values (functions, cycles).
- The same input and mode always produce a byte-identical `JSON.stringify(report)`
  (stable ordering, no timestamps) — SC-005.
- `languageCompleteness` is present whenever the document passes the version gate.

## ValidationReport (JSON shape; also the CLI `--format json` output)

```json
{
  "validatorSchemaVersion": "1.0",
  "documentSchemaVersion": "1.0",
  "mode": "authoring",
  "isValid": false,
  "errorCount": 1,
  "warningCount": 1,
  "issues": [
    {
      "severity": "error",
      "ruleCode": "tag.unknown",
      "elementType": "task",
      "elementId": "compliment-marathon",
      "language": "pl",
      "fieldPath": "/tasks/0/localizations/pl/body",
      "message": "task \"compliment-marathon\" [pl] /tasks/0/localizations/pl/body: unknown tag {gracz_x}.",
      "expected": ["gracz", "losowy_gracz", "losowy_gracz_2", "nastepny_gracz", "wszyscy", "timer", "liczba_graczy", "numer_rundy", "sponsor"],
      "actual": "gracz_x",
      "textPosition": 0
    },
    {
      "severity": "warning",
      "ruleCode": "category.without-tasks",
      "elementType": "category",
      "elementId": "memories",
      "fieldPath": "/categories/1",
      "message": "category \"memories\" /categories/1: has no non-retired tasks; it will not appear in the game."
    }
  ],
  "languageCompleteness": [
    {
      "language": "pl",
      "nativeName": "Polski",
      "packs": { "total": 1, "localized": 1, "verified": 1, "localizedPercent": 100, "verifiedPercent": 100 },
      "categories": { "total": 2, "localized": 2, "verified": 2, "localizedPercent": 100, "verifiedPercent": 100 },
      "tasks": { "total": 10, "localized": 10, "available": 10, "verified": 8, "localizedPercent": 100, "verifiedPercent": 80 }
    }
  ]
}
```

Rules:
- `isValid` ⇔ `errorCount === 0`.
- Optional issue keys (`elementId`, `language`, `expected`, `actual`, `textPosition`) are
  omitted, not `null`, when not applicable.
- `fieldPath` is a JSON Pointer (RFC 6901) into the input document; `""` for the root.
- Percentages are rounded to one decimal; `total = 0` → percent `100`.
- Issue order: document/version → `contentSet` → `language` → `pack` → `category` →
  `task`; within a type by array index, then language, field path, rule code.

## Text format (`formatValidationReportAsText`, CLI default)

```text
Content set: INVALID (schema 1.0, mode authoring) — 1 error, 1 warning

task "compliment-marathon"
  ERROR   tag.unknown  [pl] /tasks/0/localizations/pl/body (at character 0)
          unknown tag {gracz_x}. Expected one of: gracz, losowy_gracz, …

category "memories"
  WARNING category.without-tasks  /categories/1
          has no non-retired tasks; it will not appear in the game.

Language completeness        packs      categories   tasks (available)   verified tasks
  pl  Polski                 1/1 100%   2/2 100%     10/10 (10) 100%     8/10 80%
```

## CLI

Invocation (from repo root):

```bash
npm run content:validate -- <file> [--mode authoring|release] [--format text|json]
# equivalent:
node packages/content-model/src/cli/validateContentSetCommand.ts <file> [options]
```

| Situation | stdout | stderr | Exit code |
|-----------|--------|--------|-----------|
| No errors (warnings allowed) | report | — | `0` |
| Validation errors (incl. `document.*`, `schema.*`) | report | — | `1` |
| Missing/unknown argument, unknown option value | — | usage text | `2` |
| File not found / unreadable | — | one-line error | `2` |

- Unparsable JSON is a *validation* result (`document.unreadable`, exit `1`) so agents get
  the structured report.
- `--format json` prints exactly one JSON document (the report) and nothing else.
- No network, no prompts, no colour codes when stdout is not a TTY.

## Generator script

```bash
npm run generate --workspace @spinzy/content-model
```

Rewrites `schema/content-set.v1.schema.json`, `schema/content-vocabulary.v1.json` and the
`<!-- generated:* -->` sections of `docs/authoring-guide.{en,pl}.md`. Idempotent. The test
`generatedArtifactsAreFresh` fails with the command to run when output differs.
