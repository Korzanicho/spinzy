import { computeLanguageCompleteness } from '../completeness/computeLanguageCompleteness.ts';
import type { z } from 'zod';

import {
  categorySchema,
  contentSetEnvelopeSchema,
  languageSchema,
  packSchema,
  taskSchema,
} from '../contentSet/contentSetSchema.ts';
import { checkSchemaVersion } from '../schemaVersion.ts';
import { semanticRules } from './rules/semanticRules.ts';
import { reportStructureIssues } from './structureIssues.ts';
import {
  COLLECTION_BY_TYPE,
  parsedEntries,
  ValidationContext,
  type CatalogElementType,
  type ElementEntry,
} from './validationContext.ts';
import {
  IssueCollector,
  buildValidationReport,
  type ValidationMode,
  type ValidationReport,
} from './validationReport.ts';

type JsonRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is JsonRecord =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const stringField = (value: unknown, key: string): string | undefined => {
  const field = isRecord(value) ? value[key] : undefined;
  return typeof field === 'string' ? field : undefined;
};

const ROOT_LOCATION = { elementType: 'contentSet', fieldPath: '' } as const;
const VERSION_LOCATION = { elementType: 'contentSet', fieldPath: '/schemaVersion' } as const;

/** Applies the document and version gates; returns the document's schemaVersion string when present. */
function checkGates(document: unknown, collector: IssueCollector): string | undefined {
  const schemaVersion = stringField(document, 'schemaVersion');
  if (schemaVersion === undefined) {
    collector.report(
      'document.not-a-content-set',
      ROOT_LOCATION,
      'the document is not a content set; the root must be a JSON object with a string "schemaVersion" such as "1.0".',
      { expected: 'object with "schemaVersion"' },
    );
    return undefined;
  }
  const versionProblem = checkSchemaVersion(schemaVersion);
  if (versionProblem) {
    const { ruleCode, problem, expected, actual } = versionProblem;
    collector.report(ruleCode, VERSION_LOCATION, problem, { expected, actual });
  }
  return schemaVersion;
}

function buildEntries<Parsed>(
  elementType: CatalogElementType,
  rawElements: unknown,
  schema: z.ZodType<Parsed>,
  collector: IssueCollector,
  idKey: string,
  parentKey?: string,
): ElementEntry<Parsed>[] {
  if (!Array.isArray(rawElements)) return [];
  const collection = COLLECTION_BY_TYPE[elementType];
  return rawElements.map((raw: unknown, index) => {
    const pointer = `/${collection}/${index}`;
    const id = stringField(raw, idKey);
    const status = stringField(raw, 'status');
    const parentId = parentKey === undefined ? undefined : stringField(raw, parentKey);
    const result = schema.safeParse(raw);
    if (!result.success) {
      reportStructureIssues(
        collector,
        { elementType, ...(id === undefined ? {} : { elementId: id }), pointer, raw },
        result.error.issues,
      );
    }
    return {
      elementType,
      index,
      pointer,
      ...(id === undefined ? {} : { id }),
      ...(status === undefined ? {} : { status }),
      ...(parentId === undefined ? {} : { parentId }),
      ...(result.success ? { parsed: result.data } : {}),
    };
  });
}

const parsedValues = <Parsed>(entries: readonly ElementEntry<Parsed>[]): Parsed[] =>
  parsedEntries(entries).map((entry) => entry.parsed);

/**
 * Validates a parsed JSON document: document gate → version gate → structure → semantics.
 * Never throws for JSON-compatible input.
 */
export function validateContentSet(
  document: unknown,
  options: { readonly mode?: ValidationMode } = {},
): ValidationReport {
  const mode = options.mode ?? 'authoring';
  const gateCollector = new IssueCollector();
  const schemaVersion = checkGates(document, gateCollector);
  if (gateCollector.issues.length > 0 || !isRecord(document)) {
    return buildValidationReport(gateCollector.issues, mode, schemaVersion);
  }

  const envelopeCollector = new IssueCollector();
  const envelope = contentSetEnvelopeSchema.safeParse(document);
  if (!envelope.success) {
    reportStructureIssues(
      envelopeCollector,
      { ...ROOT_LOCATION, pointer: '', raw: document },
      envelope.error.issues,
    );
  }

  const context = new ValidationContext(mode, {
    languages: buildEntries(
      'language',
      document.languages,
      languageSchema,
      envelopeCollector,
      'code',
    ),
    packs: buildEntries('pack', document.packs, packSchema, envelopeCollector, 'id'),
    categories: buildEntries(
      'category',
      document.categories,
      categorySchema,
      envelopeCollector,
      'id',
      'packId',
    ),
    tasks: buildEntries('task', document.tasks, taskSchema, envelopeCollector, 'id', 'categoryId'),
  });
  for (const rule of semanticRules(mode)) rule(context);

  return buildValidationReport(
    [...envelopeCollector.issues, ...context.collector.issues],
    mode,
    schemaVersion,
    computeLanguageCompleteness({
      languages: parsedValues(context.languages),
      packs: parsedValues(context.packs),
      categories: parsedValues(context.categories),
      tasks: parsedValues(context.tasks),
    }),
  );
}
