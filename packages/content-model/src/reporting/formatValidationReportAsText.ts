import type {
  ElementCompleteness,
  LanguageCompleteness,
} from '../completeness/computeLanguageCompleteness.ts';
import {
  describeIssueElement,
  describeIssueLocation,
  type ValidationIssue,
  type ValidationReport,
} from '../validation/validationReport.ts';

const SEVERITY_LABEL_WIDTH = 8;
const ISSUE_INDENT = '  ';
const PROBLEM_INDENT = ' '.repeat(ISSUE_INDENT.length + SEVERITY_LABEL_WIDTH);

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

function formatHeader(report: ValidationReport): string {
  const status = report.isValid ? 'VALID' : 'INVALID';
  const schema = report.documentSchemaVersion ?? 'unknown';
  return `Content set: ${status} (schema ${schema}, mode ${report.mode}) — ${plural(report.errorCount, 'error')}, ${plural(report.warningCount, 'warning')}`;
}

function formatExpected(expected: ValidationIssue['expected']): string {
  if (expected === undefined) return '';
  if (Array.isArray(expected)) return ` Expected one of: ${expected.join(', ')}`;
  return ` Expected: ${String(expected)}`;
}

function formatIssue(issue: ValidationIssue): string[] {
  const label = issue.severity.toUpperCase().padEnd(SEVERITY_LABEL_WIDTH);
  const language = issue.language === undefined ? '' : `[${issue.language}] `;
  const path = issue.fieldPath === '' ? '(root)' : issue.fieldPath;
  const position = issue.textPosition === undefined ? '' : ` (at character ${issue.textPosition})`;
  const prefix = describeIssueLocation(issue);
  const problem = issue.message.startsWith(prefix)
    ? issue.message.slice(prefix.length)
    : issue.message;
  return [
    `${ISSUE_INDENT}${label}${issue.ruleCode}  ${language}${path}${position}`,
    `${PROBLEM_INDENT}${problem}${formatExpected(issue.expected)}`,
  ];
}

const COMPLETENESS_HEADINGS = [
  'Language completeness',
  'packs',
  'categories',
  'tasks (available)',
  'verified tasks',
];
const COMPLETENESS_COLUMN_WIDTHS = [29, 11, 13, 20];
const LANGUAGE_CODE_WIDTH = 4;

const formatPercent = (value: number) => `${value}%`;
const formatShare = (part: number, total: number, percentValue: number) =>
  `${part}/${total} ${formatPercent(percentValue)}`;
const formatLocalized = (counts: ElementCompleteness) =>
  formatShare(counts.localized, counts.total, counts.localizedPercent);

function formatTableRow(cells: readonly string[]): string {
  return cells
    .map((cell, index) => {
      const width = COMPLETENESS_COLUMN_WIDTHS[index];
      return width === undefined ? cell : cell.padEnd(Math.max(width, cell.length + 1));
    })
    .join('');
}

function formatCompletenessTable(entries: readonly LanguageCompleteness[]): string[] {
  return [
    formatTableRow(COMPLETENESS_HEADINGS),
    ...entries.map(({ language, nativeName, packs, categories, tasks }) =>
      formatTableRow([
        `${ISSUE_INDENT}${language.padEnd(LANGUAGE_CODE_WIDTH)}${nativeName}`,
        formatLocalized(packs),
        formatLocalized(categories),
        `${tasks.localized}/${tasks.total} (${tasks.available}) ${formatPercent(tasks.localizedPercent)}`,
        formatShare(tasks.verified, tasks.total, tasks.verifiedPercent),
      ]),
    ),
  ];
}

/** Human-readable report: a header, then issues grouped by element and the language completeness table (contracts/validator-interfaces.md). */
export function formatValidationReportAsText(report: ValidationReport): string {
  const lines = [formatHeader(report)];
  let currentGroup: string | undefined;
  for (const issue of report.issues) {
    const group = describeIssueElement(issue);
    if (group !== currentGroup) {
      lines.push('', group);
      currentGroup = group;
    }
    lines.push(...formatIssue(issue));
  }
  if (report.languageCompleteness && report.languageCompleteness.length > 0) {
    lines.push('', ...formatCompletenessTable(report.languageCompleteness));
  }
  return `${lines.join('\n')}\n`;
}
