import type { TaskAudience, TaskLocalizationTemplateField } from '../vocabulary/closedLists.ts';
import {
  findTagDefinition,
  tagCatalog,
  type TemplateTagDefinition,
} from '../vocabulary/tagCatalog.ts';
import {
  parseTemplateTags,
  type ParsedTemplateTag,
  type TemplateTagParseResult,
} from './parseTemplateTags.ts';

/** What a single template text is judged against, without any game data. */
export interface TemplateContext {
  readonly audience: TaskAudience;
  readonly field: TaskLocalizationTemplateField;
  readonly isSponsored: boolean;
  readonly isOngoing: boolean;
}

/** Issue codes shared by the content validator and the template engine. */
export type TemplateIssueCode =
  | 'tag.syntax'
  | 'tag.unknown'
  | 'tag.not-allowed-for-audience'
  | 'tag.not-allowed-in-field'
  | 'tag.sponsor-outside-sponsored-task'
  | 'timer.out-of-range'
  | 'timer.multiple'
  | 'timer.in-ongoing-task'
  | 'tag.second-random-player-without-first';

export interface TemplateTagIssue<Code extends string = TemplateIssueCode> {
  readonly code: Code;
  readonly textPosition?: number;
  readonly tagName?: string;
  readonly expected?: string | number | readonly string[];
  readonly actual?: string | number;
  /** English and actionable; carries no JSON path (the validator adds the location). */
  readonly message: string;
}

/** Like {@link TemplateContext}, but also accepts `title` so the validator can judge titles. */
export interface TemplateFieldContext extends Omit<TemplateContext, 'field'> {
  readonly field: TaskLocalizationTemplateField | 'title';
}

const catalogNames: readonly string[] = tagCatalog.map((definition) => definition.name);

export function formatTag(tag: Pick<ParsedTemplateTag, 'name' | 'parameter'>): string {
  return tag.parameter === undefined ? `{${tag.name}}` : `{${tag.name}:${tag.parameter}}`;
}

function tagIssue(
  code: TemplateIssueCode,
  tag: ParsedTemplateTag,
  problem: string,
  details: Pick<TemplateTagIssue, 'expected' | 'actual'> = {},
): TemplateTagIssue {
  return {
    code,
    textPosition: tag.textPosition,
    tagName: tag.name,
    ...details,
    message: `${formatTag(tag)} at character ${tag.textPosition}: ${problem}`,
  };
}

/** Pushes field and parameter issues; returns false when later checks for the tag make no sense. */
function checkPlacementAndParameter(
  issues: TemplateTagIssue[],
  tag: ParsedTemplateTag,
  definition: TemplateTagDefinition,
  field: TemplateFieldContext['field'],
): boolean {
  if (field === 'title' || !definition.allowedFields.some((allowed) => allowed === field)) {
    const allowedFields = field === 'title' ? [] : [...definition.allowedFields];
    issues.push(
      tagIssue(
        'tag.not-allowed-in-field',
        tag,
        `this tag may not be used in "${field}"; move it to ${allowedFields.length === 0 ? 'the body' : allowedFields.join(' or ')} or remove it.`,
        { expected: allowedFields, actual: field },
      ),
    );
    return false;
  }
  const { parameter } = definition;
  if (parameter === null) {
    if (tag.parameter === undefined) return true;
    issues.push(
      tagIssue(
        'tag.syntax',
        tag,
        `{${definition.name}} takes no parameter; write {${definition.name}}.`,
      ),
    );
    return false;
  }
  if (tag.parameter === undefined) {
    issues.push(
      tagIssue(
        'tag.syntax',
        tag,
        `{${definition.name}} needs a whole-number parameter, e.g. {${definition.name}:${parameter.minimum}}.`,
      ),
    );
    return false;
  }
  if (tag.parameter < parameter.minimum || tag.parameter > parameter.maximum) {
    issues.push(
      tagIssue(
        'timer.out-of-range',
        tag,
        `the value must be between ${parameter.minimum} and ${parameter.maximum} ${parameter.unit}.`,
        {
          expected: [String(parameter.minimum), String(parameter.maximum)],
          actual: tag.parameter,
        },
      ),
    );
  }
  return true;
}

function checkTaskConstraints(
  issues: TemplateTagIssue[],
  tag: ParsedTemplateTag,
  definition: TemplateTagDefinition,
  context: TemplateFieldContext,
): void {
  if (!definition.allowedAudiences.includes(context.audience)) {
    issues.push(
      tagIssue(
        'tag.not-allowed-for-audience',
        tag,
        `this tag cannot be used in a task for "${context.audience}"; use a tag allowed for that audience or change "audience".`,
        { expected: [...definition.allowedAudiences], actual: context.audience },
      ),
    );
  }
  if (definition.requiresSponsorship && !context.isSponsored) {
    issues.push(
      tagIssue(
        'tag.sponsor-outside-sponsored-task',
        tag,
        'this tag needs a sponsored task; add "sponsorship" or remove the tag.',
      ),
    );
  }
  if (definition.forbiddenInOngoing && context.isOngoing) {
    issues.push(
      tagIssue(
        'timer.in-ongoing-task',
        tag,
        'an ongoing task cannot use this tag in its body; remove the tag or the "ongoing" trait.',
      ),
    );
  }
}

function checkOccurrences(issues: TemplateTagIssue[], tags: readonly ParsedTemplateTag[]): void {
  const seen = new Map<string, number>();
  for (const tag of tags) {
    const maxOccurrences = findTagDefinition(tag.name)?.maxOccurrencesPerText;
    if (maxOccurrences == null) continue;
    const count = (seen.get(tag.name) ?? 0) + 1;
    seen.set(tag.name, count);
    if (count !== maxOccurrences + 1) continue;
    issues.push(
      tagIssue(
        'timer.multiple',
        tag,
        `{${tag.name}} may appear at most ${maxOccurrences} time(s) in one text; keep only one.`,
        {
          expected: maxOccurrences,
          actual: tags.filter((other) => other.name === tag.name).length,
        },
      ),
    );
  }
}

/** Per-text rules over an already parsed text; used by the validator with its parse cache. */
export function findParsedTemplateTagIssues(
  parsed: TemplateTagParseResult,
  context: TemplateFieldContext,
): TemplateTagIssue[] {
  const issues: TemplateTagIssue[] = parsed.syntaxProblems.map((problem) => ({
    code: 'tag.syntax',
    textPosition: problem.textPosition,
    message: `${problem.message} at character ${problem.textPosition}; write tags as {name} or {name:number}.`,
  }));
  for (const tag of parsed.tags) {
    const definition = findTagDefinition(tag.name);
    if (!definition) {
      issues.push({
        code: 'tag.unknown',
        textPosition: tag.textPosition,
        tagName: tag.name,
        expected: catalogNames,
        actual: tag.name,
        message: `unknown tag {${tag.name}} at character ${tag.textPosition}; use one of the catalog tags.`,
      });
      continue;
    }
    if (checkPlacementAndParameter(issues, tag, definition, context.field)) {
      checkTaskConstraints(issues, tag, definition, context);
    }
  }
  checkOccurrences(issues, parsed.tags);
  return issues;
}

/**
 * Every per-text tag issue of one template text (syntax, catalog, field, audience, sponsor and
 * timer rules), in the order the content validator reports them. Cross-text rules are separate
 * ({@link findSecondRandomPlayerIssue}).
 */
export function findTemplateTagIssues(text: string, context: TemplateContext): TemplateTagIssue[] {
  return findParsedTemplateTagIssues(parseTemplateTags(text), context);
}
