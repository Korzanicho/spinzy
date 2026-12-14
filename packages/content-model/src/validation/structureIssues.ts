import type { z } from 'zod';

import type { IssueCollector, IssueLocation, ValidationElementType } from './validationReport.ts';
import { joinPointer } from './validationReport.ts';

type ZodIssue = z.core.$ZodIssue;
type PathSegment = PropertyKey;

function valueAt(root: unknown, path: readonly PathSegment[]): { found: boolean; value: unknown } {
  let current = root;
  for (const segment of path) {
    if (current === null || typeof current !== 'object' || !Object.hasOwn(current, segment)) {
      return { found: false, value: undefined };
    }
    current = (current as Record<PropertyKey, unknown>)[segment];
  }
  return { found: true, value: current };
}

export function jsonTypeOf(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (Number.isInteger(value)) return 'integer';
  return typeof value;
}

function describeValue(value: unknown): string | number | boolean | undefined {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  return undefined;
}

function languageInPath(path: readonly PathSegment[]): string | undefined {
  const index = path.indexOf('localizations');
  const language = index === -1 ? undefined : path[index + 1];
  return typeof language === 'string' ? language : undefined;
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

export interface StructureTarget {
  readonly elementType: ValidationElementType;
  readonly elementId?: string;
  readonly pointer: string;
  readonly raw: unknown;
}

/** Maps Zod issues of one element (or the root envelope) onto `structure.*` rule codes. */
export function reportStructureIssues(
  collector: IssueCollector,
  target: StructureTarget,
  issues: readonly ZodIssue[],
): void {
  for (const issue of issues) {
    const location = (path: readonly PathSegment[]): IssueLocation => {
      const language = languageInPath(path);
      return {
        elementType: target.elementType,
        ...(target.elementId === undefined ? {} : { elementId: target.elementId }),
        ...(language === undefined ? {} : { language }),
        fieldPath: joinPointer(target.pointer, ...path.map(String)),
      };
    };
    const { found, value } = valueAt(target.raw, issue.path);

    if (issue.code === 'unrecognized_keys') {
      for (const key of issue.keys) {
        collector.report(
          'structure.unknown-field',
          location([...issue.path, key]),
          `unknown field "${key}"; remove it, or keep custom data under "extensions" with a namespaced key such as "studio.note".`,
          { actual: key },
        );
      }
    } else if (!found && issue.code !== 'invalid_key' && issue.code !== 'custom') {
      const expected = issue.code === 'invalid_type' ? issue.expected : undefined;
      collector.report(
        'structure.missing-field',
        location(issue.path),
        `required field "${String(issue.path.at(-1))}" is missing; add it.`,
        expected === undefined ? {} : { expected },
      );
    } else if (issue.code === 'invalid_type') {
      const actual = jsonTypeOf(value);
      collector.report(
        'structure.invalid-type',
        location(issue.path),
        `expected a value of type ${issue.expected}, found ${actual}; change the value's JSON type.`,
        { expected: issue.expected, actual },
      );
    } else if (issue.code === 'invalid_value') {
      const allowed = issue.values.map(String);
      const actual = describeValue(value);
      collector.report(
        'structure.invalid-value',
        location(issue.path),
        `${actual === undefined ? 'the value' : JSON.stringify(actual)} is not an allowed value; use one of the listed values.`,
        { expected: allowed, ...(actual === undefined ? {} : { actual }) },
      );
    } else {
      const actual = describeValue(value);
      collector.report(
        'structure.invalid-value',
        location(issue.path),
        `invalid value (${lowerFirst(issue.message)}); correct it to match the content-set schema.`,
        actual === undefined ? {} : { actual },
      );
    }
  }
}
