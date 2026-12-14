import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatValidationReportAsText } from '../src/reporting/formatValidationReportAsText.ts';
import type { ValidationReport } from '../src/validation/validationReport.ts';

const report: ValidationReport = {
  validatorSchemaVersion: '1.0',
  documentSchemaVersion: '1.0',
  mode: 'authoring',
  isValid: false,
  errorCount: 2,
  warningCount: 1,
  issues: [
    {
      severity: 'error',
      ruleCode: 'tag.unknown',
      elementType: 'task',
      elementId: 'compliment-marathon',
      language: 'pl',
      fieldPath: '/tasks/0/localizations/pl/body',
      message:
        'task "compliment-marathon" [pl] /tasks/0/localizations/pl/body: unknown tag {gracz_x}.',
      expected: ['gracz', 'wszyscy'],
      actual: 'gracz_x',
      textPosition: 0,
    },
    {
      severity: 'error',
      ruleCode: 'text.too-long',
      elementType: 'task',
      elementId: 'compliment-marathon',
      language: 'en',
      fieldPath: '/tasks/0/localizations/en/title',
      message:
        'task "compliment-marathon" [en] /tasks/0/localizations/en/title: title is too long.',
      expected: 40,
      actual: 41,
    },
    {
      severity: 'warning',
      ruleCode: 'category.without-tasks',
      elementType: 'category',
      elementId: 'memories',
      fieldPath: '/categories/1',
      message: 'category "memories" /categories/1: has no non-retired tasks.',
    },
  ],
};

test('formats header, element groups, positions and expected values', () => {
  assert.equal(
    formatValidationReportAsText(report),
    [
      'Content set: INVALID (schema 1.0, mode authoring) — 2 errors, 1 warning',
      '',
      'task "compliment-marathon"',
      '  ERROR   tag.unknown  [pl] /tasks/0/localizations/pl/body (at character 0)',
      '          unknown tag {gracz_x}. Expected one of: gracz, wszyscy',
      '  ERROR   text.too-long  [en] /tasks/0/localizations/en/title',
      '          title is too long. Expected: 40',
      '',
      'category "memories"',
      '  WARNING category.without-tasks  /categories/1',
      '          has no non-retired tasks.',
      '',
    ].join('\n'),
  );
});

test('a valid report without a document version prints only the header', () => {
  const text = formatValidationReportAsText({
    validatorSchemaVersion: '1.0',
    mode: 'release',
    isValid: true,
    errorCount: 0,
    warningCount: 0,
    issues: [],
  });
  assert.equal(text, 'Content set: VALID (schema unknown, mode release) — 0 errors, 0 warnings\n');
});

test('document-level issues are grouped under "content set"', () => {
  const text = formatValidationReportAsText({
    validatorSchemaVersion: '1.0',
    mode: 'authoring',
    isValid: false,
    errorCount: 1,
    warningCount: 0,
    issues: [
      {
        severity: 'error',
        ruleCode: 'document.unreadable',
        elementType: 'contentSet',
        fieldPath: '',
        message: 'content set: the file is not valid JSON at line 3, column 7.',
        expected: 'valid UTF-8 JSON',
      },
    ],
  });
  assert.match(
    text,
    /\ncontent set\n {2}ERROR {3}document\.unreadable {2}\(root\)\n {10}the file is not valid JSON at line 3, column 7\. Expected: valid UTF-8 JSON\n/,
  );
});

test('ends with the language completeness table', () => {
  const counts = (localized: number, verified: number, total: number) => ({
    total,
    localized,
    verified,
    localizedPercent: Math.round((localized * 1000) / total) / 10,
    verifiedPercent: Math.round((verified * 1000) / total) / 10,
  });
  const text = formatValidationReportAsText({
    validatorSchemaVersion: '1.0',
    documentSchemaVersion: '1.0',
    mode: 'authoring',
    isValid: true,
    errorCount: 0,
    warningCount: 0,
    issues: [],
    languageCompleteness: [
      {
        language: 'pl',
        nativeName: 'Polski',
        packs: counts(1, 1, 1),
        categories: counts(2, 2, 2),
        tasks: { ...counts(10, 8, 10), available: 10 },
      },
      {
        language: 'de',
        nativeName: 'Deutsch',
        packs: counts(1, 1, 1),
        categories: counts(2, 2, 2),
        tasks: { ...counts(2, 1, 3), available: 1 },
      },
    ],
  });
  assert.equal(
    text,
    [
      'Content set: VALID (schema 1.0, mode authoring) — 0 errors, 0 warnings',
      '',
      'Language completeness        packs      categories   tasks (available)   verified tasks',
      '  pl  Polski                 1/1 100%   2/2 100%     10/10 (10) 100%     8/10 80%',
      '  de  Deutsch                1/1 100%   2/2 100%     2/3 (1) 66.7%       1/3 33.3%',
      '',
    ].join('\n'),
  );
});
