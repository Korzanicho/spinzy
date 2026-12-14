import type { LanguageCompleteness } from '../completeness/computeLanguageCompleteness.ts';
import { SUPPORTED_SCHEMA_VERSION, formatSchemaVersion } from '../schemaVersion.ts';
import {
  severityOf,
  type ValidationRuleCode,
  type ValidationSeverity,
} from './validationRuleCodes.ts';

export type ValidationMode = 'authoring' | 'release';
export type ValidationElementType = 'contentSet' | 'language' | 'pack' | 'category' | 'task';
export type ValidationValue = string | number | boolean | readonly (string | number)[];

export interface ValidationIssue {
  readonly severity: ValidationSeverity;
  readonly ruleCode: string;
  readonly elementType: ValidationElementType;
  readonly elementId?: string;
  readonly language?: string;
  readonly fieldPath: string;
  readonly message: string;
  readonly expected?: ValidationValue;
  readonly actual?: ValidationValue;
  readonly textPosition?: number;
}

export interface ValidationReport {
  readonly validatorSchemaVersion: string;
  readonly documentSchemaVersion?: string;
  readonly mode: ValidationMode;
  readonly isValid: boolean;
  readonly errorCount: number;
  readonly warningCount: number;
  readonly issues: readonly ValidationIssue[];
  /** Present whenever the document passed the version gate. */
  readonly languageCompleteness?: readonly LanguageCompleteness[];
}

/** Where an issue sits in the document. */
export interface IssueLocation {
  readonly elementType: ValidationElementType;
  readonly elementId?: string;
  readonly language?: string;
  readonly fieldPath: string;
}

export interface IssueDetails {
  readonly expected?: ValidationValue;
  readonly actual?: ValidationValue;
  readonly textPosition?: number;
}

export const VALIDATOR_SCHEMA_VERSION = formatSchemaVersion(SUPPORTED_SCHEMA_VERSION);

/** Group heading for an element, e.g. `task "compliment-marathon"` or `content set`. */
export function describeIssueElement(location: Omit<IssueLocation, 'fieldPath'>): string {
  if (location.elementType === 'contentSet') return 'content set';
  if (location.elementId === undefined) return location.elementType;
  return `${location.elementType} "${location.elementId}"`;
}

/** Message prefix naming the element, language and field, ending with ": ". */
export function describeIssueLocation(location: IssueLocation): string {
  const language = location.language === undefined ? '' : ` [${location.language}]`;
  const field = location.fieldPath === '' ? '' : ` ${location.fieldPath}`;
  return `${describeIssueElement(location)}${language}${field}: `;
}

/** Escapes one JSON Pointer segment (RFC 6901). */
export function toPointerSegment(segment: string | number): string {
  return String(segment).replaceAll('~', '~0').replaceAll('/', '~1');
}

export function joinPointer(base: string, ...segments: (string | number)[]): string {
  return segments.reduce<string>((path, segment) => `${path}/${toPointerSegment(segment)}`, base);
}

/** Accumulates issues; messages are "location: what is wrong and how to fix it". */
export class IssueCollector {
  readonly issues: ValidationIssue[] = [];

  report(
    ruleCode: ValidationRuleCode,
    location: IssueLocation,
    problem: string,
    details: IssueDetails = {},
  ): void {
    const issue: Record<string, unknown> = {
      severity: severityOf(ruleCode),
      ruleCode,
      elementType: location.elementType,
    };
    if (location.elementId !== undefined) issue.elementId = location.elementId;
    if (location.language !== undefined) issue.language = location.language;
    issue.fieldPath = location.fieldPath;
    issue.message = `${describeIssueLocation(location)}${problem}`;
    if (details.expected !== undefined) issue.expected = details.expected;
    if (details.actual !== undefined) issue.actual = details.actual;
    if (details.textPosition !== undefined) issue.textPosition = details.textPosition;
    this.issues.push(issue as unknown as ValidationIssue);
  }
}

const ELEMENT_TYPE_RANK: Record<ValidationElementType, number> = {
  contentSet: 0,
  language: 1,
  pack: 2,
  category: 3,
  task: 4,
};

function elementIndexOf(issue: ValidationIssue): number {
  const index = issue.fieldPath.split('/')[2];
  return index !== undefined && /^[0-9]+$/.test(index) ? Number(index) : -1;
}

function compareText(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

function compareIssues(left: ValidationIssue, right: ValidationIssue): number {
  return (
    ELEMENT_TYPE_RANK[left.elementType] - ELEMENT_TYPE_RANK[right.elementType] ||
    elementIndexOf(left) - elementIndexOf(right) ||
    compareText(left.language ?? '', right.language ?? '') ||
    compareText(left.fieldPath, right.fieldPath) ||
    compareText(left.ruleCode, right.ruleCode) ||
    compareText(left.message, right.message)
  );
}

export function buildValidationReport(
  issues: readonly ValidationIssue[],
  mode: ValidationMode,
  documentSchemaVersion?: string,
  languageCompleteness?: readonly LanguageCompleteness[],
): ValidationReport {
  const sortedIssues = [...issues].sort(compareIssues);
  const errorCount = sortedIssues.filter((issue) => issue.severity === 'error').length;
  return {
    validatorSchemaVersion: VALIDATOR_SCHEMA_VERSION,
    ...(documentSchemaVersion === undefined ? {} : { documentSchemaVersion }),
    mode,
    isValid: errorCount === 0,
    errorCount,
    warningCount: sortedIssues.length - errorCount,
    issues: sortedIssues,
    ...(languageCompleteness === undefined ? {} : { languageCompleteness }),
  };
}
