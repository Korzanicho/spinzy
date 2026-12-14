import type { Task } from '../../contentSet/contentSetTypes.ts';
import type { ParsedTemplateTag } from '../../templateTags/parseTemplateTags.ts';
import {
  findTagDefinition,
  tagCatalog,
  type TemplateTagDefinition,
} from '../../vocabulary/tagCatalog.ts';
import {
  parsedEntries,
  type ParsedEntry,
  type SemanticRule,
  type ValidationContext,
} from '../validationContext.ts';
import {
  formatTag,
  referenceLocalization,
  sameTagSet,
  tagSetOf,
  taskTexts,
  type TaskText,
} from './taskTexts.ts';

const catalogNames = tagCatalog.map((definition) => definition.name);

interface TagCheck {
  readonly context: ValidationContext;
  readonly entry: ParsedEntry<Task>;
  readonly text: TaskText;
  readonly tag: ParsedTemplateTag;
  readonly definition: TemplateTagDefinition;
}

function reportTag(
  check: TagCheck,
  ruleCode: Parameters<ValidationContext['report']>[0],
  problem: string,
  details: { expected?: string | number | readonly string[]; actual?: string | number } = {},
): void {
  check.context.report(
    ruleCode,
    check.entry,
    check.text.path,
    `${formatTag(check.tag)} at character ${check.tag.textPosition}: ${problem}`,
    {
      ...details,
      language: check.text.language,
      textPosition: check.tag.textPosition,
    },
  );
}

/** Returns false when later checks for the tag make no sense. */
function checkPlacementAndParameter(check: TagCheck): boolean {
  const { definition, text, tag } = check;
  const field = text.field;
  if (field === 'title' || !definition.allowedFields.some((allowed) => allowed === field)) {
    const allowedFields = field === 'title' ? [] : [...definition.allowedFields];
    reportTag(
      check,
      'tag.not-allowed-in-field',
      `this tag may not be used in "${field}"; move it to ${allowedFields.length === 0 ? 'the body' : allowedFields.join(' or ')} or remove it.`,
      { expected: allowedFields, actual: field },
    );
    return false;
  }
  const { parameter } = definition;
  if (parameter === null && tag.parameter !== undefined) {
    reportTag(
      check,
      'tag.syntax',
      `{${definition.name}} takes no parameter; write {${definition.name}}.`,
    );
    return false;
  }
  if (parameter !== null && tag.parameter === undefined) {
    reportTag(
      check,
      'tag.syntax',
      `{${definition.name}} needs a whole-number parameter, e.g. {${definition.name}:${parameter.minimum}}.`,
    );
    return false;
  }
  if (
    parameter !== null &&
    tag.parameter !== undefined &&
    (tag.parameter < parameter.minimum || tag.parameter > parameter.maximum)
  ) {
    reportTag(
      check,
      'timer.out-of-range',
      `the value must be between ${parameter.minimum} and ${parameter.maximum} ${parameter.unit}.`,
      { expected: [String(parameter.minimum), String(parameter.maximum)], actual: tag.parameter },
    );
  }
  return true;
}

function checkTaskConstraints(check: TagCheck): void {
  const { definition } = check;
  const task = check.entry.parsed;
  if (!definition.allowedAudiences.includes(task.audience)) {
    reportTag(
      check,
      'tag.not-allowed-for-audience',
      `this tag cannot be used in a task for "${task.audience}"; use a tag allowed for that audience or change "audience".`,
      { expected: [...definition.allowedAudiences], actual: task.audience },
    );
  }
  if (definition.requiresSponsorship && task.sponsorship === undefined) {
    reportTag(
      check,
      'tag.sponsor-outside-sponsored-task',
      'this tag needs a sponsored task; add "sponsorship" or remove the tag.',
    );
  }
  if (definition.forbiddenInOngoing && task.ongoing !== undefined) {
    reportTag(
      check,
      'timer.in-ongoing-task',
      'an ongoing task cannot use this tag in its body; remove the tag or the "ongoing" trait.',
    );
  }
}

function checkOccurrences(
  context: ValidationContext,
  entry: ParsedEntry<Task>,
  text: TaskText,
  tags: readonly ParsedTemplateTag[],
): void {
  const seen = new Map<string, number>();
  for (const tag of tags) {
    const definition = findTagDefinition(tag.name);
    if (definition?.maxOccurrencesPerText == null) continue;
    const count = (seen.get(tag.name) ?? 0) + 1;
    seen.set(tag.name, count);
    if (count !== definition.maxOccurrencesPerText + 1) continue;
    reportTag(
      { context, entry, text, tag, definition },
      'timer.multiple',
      `{${tag.name}} may appear at most ${definition.maxOccurrencesPerText} time(s) in one text; keep only one.`,
      {
        expected: definition.maxOccurrencesPerText,
        actual: tags.filter((other) => other.name === tag.name).length,
      },
    );
  }
}

function checkText(context: ValidationContext, entry: ParsedEntry<Task>, text: TaskText): void {
  const { tags, syntaxProblems } = context.parseTags(text.text);
  for (const problem of syntaxProblems) {
    context.report(
      'tag.syntax',
      entry,
      text.path,
      `${problem.message} at character ${problem.textPosition}; write tags as {name} or {name:number}.`,
      { language: text.language, textPosition: problem.textPosition },
    );
  }
  for (const tag of tags) {
    const definition = findTagDefinition(tag.name);
    if (!definition) {
      context.report(
        'tag.unknown',
        entry,
        text.path,
        `unknown tag {${tag.name}} at character ${tag.textPosition}; use one of the catalog tags.`,
        {
          expected: catalogNames,
          actual: tag.name,
          language: text.language,
          textPosition: tag.textPosition,
        },
      );
      continue;
    }
    const check = { context, entry, text, tag, definition };
    if (checkPlacementAndParameter(check)) checkTaskConstraints(check);
  }
  checkOccurrences(context, entry, text, tags);
}

const tagsInTexts: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.tasks)) {
    for (const text of taskTexts(entry.parsed)) checkText(context, entry, text);
  }
};

const tagsMatchAcrossLocalizations: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.tasks)) {
    const reference = referenceLocalization(entry.parsed);
    if (!reference) continue;
    const [referenceLanguage, referenceTexts] = reference;
    for (const [language, localization] of Object.entries(entry.parsed.localizations)) {
      if (language === referenceLanguage) continue;
      for (const field of ['body', 'endText'] as const) {
        const expectedText = referenceTexts[field];
        const actualText = localization[field];
        if (expectedText === undefined || actualText === undefined) continue;
        const expected = tagSetOf(context, expectedText);
        const actual = tagSetOf(context, actualText);
        if (sameTagSet(expected, actual)) continue;
        context.report(
          'tag.localization-mismatch',
          entry,
          ['localizations', language, field],
          `tags differ from the "${referenceLanguage}" localization (expected ${expected.join(' ') || 'no tags'}, found ${actual.join(' ') || 'no tags'}); use the same tags with the same parameters.`,
          { expected, actual, language },
        );
      }
    }
  }
};

export const tagRules: readonly SemanticRule[] = [tagsInTexts, tagsMatchAcrossLocalizations];
