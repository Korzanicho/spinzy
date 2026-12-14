import type { Task, TaskLocalization } from '../../contentSet/contentSetTypes.ts';
import type { ParsedTemplateTag } from '../../templateTags/parseTemplateTags.ts';
import type { ValidationContext } from '../validationContext.ts';

export const TASK_TEXT_FIELDS = ['title', 'body', 'alternativeBody', 'endText'] as const;
export type TaskTextField = (typeof TASK_TEXT_FIELDS)[number];

export interface TaskText {
  readonly language: string;
  readonly field: TaskTextField;
  readonly text: string;
  readonly path: readonly string[];
}

export function* taskTexts(task: Task): Generator<TaskText> {
  for (const [language, localization] of Object.entries(task.localizations)) {
    for (const field of TASK_TEXT_FIELDS) {
      const text = localization[field];
      if (text !== undefined)
        yield { language, field, text, path: ['localizations', language, field] };
    }
  }
}

export function formatTag(tag: ParsedTemplateTag): string {
  return tag.parameter === undefined ? `{${tag.name}}` : `{${tag.name}:${tag.parameter}}`;
}

/** Sorted, de-duplicated `{name[:parameter]}` set of a text (used for tag-set comparisons). */
export function tagSetOf(context: ValidationContext, text: string): string[] {
  return [...new Set(context.parseTags(text).tags.map(formatTag))].sort();
}

export function sameTagSet(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((tag, index) => tag === right[index]);
}

/** The localization other localizations are compared against: the source language, else the first. */
export function referenceLocalization(task: Task): [string, TaskLocalization] | undefined {
  const source = task.localizations[task.sourceLanguage];
  if (source) return [task.sourceLanguage, source];
  return Object.entries(task.localizations)[0];
}
