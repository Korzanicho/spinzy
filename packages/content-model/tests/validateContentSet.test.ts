import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { validateContentSet } from '../src/validation/validateContentSet.ts';
import type { ValidationIssue, ValidationReport } from '../src/validation/validationReport.ts';
import {
  MINIMAL_CONTENT_SET_PATH,
  SAMPLE_CONTENT_SET_PATH,
  readPackageJson,
} from './testSupport.ts';

type JsonObject = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const minimal = (): JsonObject => readPackageJson<JsonObject>(MINIMAL_CONTENT_SET_PATH);
const ruleCodes = (report: ValidationReport) => report.issues.map((issue) => issue.ruleCode);
const OPTIONAL_ISSUE_KEYS = ['elementId', 'language', 'expected', 'actual', 'textPosition'];
const REQUIRED_ISSUE_KEYS = ['severity', 'ruleCode', 'elementType', 'fieldPath', 'message'];

describe('validateContentSet', () => {
  for (const mode of ['authoring', 'release'] as const) {
    test(`the sample has no issues in ${mode} mode`, () => {
      const report = validateContentSet(readPackageJson(SAMPLE_CONTENT_SET_PATH), { mode });
      assert.deepEqual(report.issues, []);
      assert.equal(report.isValid, true);
      assert.equal(report.mode, mode);
    });
  }

  test('reports language completeness once the version gate passes', () => {
    const report = validateContentSet(readPackageJson(SAMPLE_CONTENT_SET_PATH));
    assert.deepEqual(
      report.languageCompleteness?.map((entry) => [
        entry.language,
        entry.tasks.total,
        entry.tasks.available,
        entry.tasks.verifiedPercent,
      ]),
      [
        ['pl', 12, 12, 100],
        ['en', 12, 12, 91.7],
      ],
    );
    const broken = minimal();
    broken.tasks[0].intensity = 'extreme';
    assert.equal(validateContentSet(broken).languageCompleteness?.length, 2);
    assert.equal('languageCompleteness' in validateContentSet({ schemaVersion: '2.0' }), false);
  });

  test('defaults to authoring mode and reports both schema versions', () => {
    const report = validateContentSet(minimal());
    assert.equal(report.mode, 'authoring');
    assert.equal(report.validatorSchemaVersion, '1.0');
    assert.equal(report.documentSchemaVersion, '1.0');
  });

  test('reports several unrelated problems at once', () => {
    const document = minimal();
    document.packs[0].accessPlan = 'gold';
    document.categories[0].localizations.en.name = ' ';
    document.tasks[0].localizations.pl.body += ' {gracz_x}';
    document.tasks[0].localizations.en.body += ' {gracz_x}';
    document.languages[1].nativeName = '';
    const report = validateContentSet(document);
    assert.deepEqual(ruleCodes(report), [
      'text.blank',
      'structure.invalid-value',
      'text.blank',
      'tag.unknown',
      'tag.unknown',
    ]);
    assert.equal(report.errorCount, 5);
    assert.equal(report.isValid, false);
  });

  test('a structurally broken category does not cause missing references or empty-parent warnings', () => {
    const document = minimal();
    document.categories[0].icon = 'star';
    const report = validateContentSet(document);
    assert.deepEqual(ruleCodes(report), ['structure.invalid-value']);
    assert.equal(report.issues[0]?.elementId, 'basics');
  });

  test('maps Zod issues to structure rule codes with JSON Pointer paths', () => {
    const document = minimal();
    document.tasks[0].revision = '1';
    delete document.tasks[0].audience;
    document.tasks[0].extra = true;
    const issues = validateContentSet(document).issues.map((issue) => [
      issue.ruleCode,
      issue.fieldPath,
    ]);
    assert.deepEqual(issues, [
      ['structure.missing-field', '/tasks/0/audience'],
      ['structure.unknown-field', '/tasks/0/extra'],
      ['structure.invalid-type', '/tasks/0/revision'],
    ]);
  });

  describe('document and version gates', () => {
    for (const [label, input] of [
      ['null', null],
      ['a number', 7],
      ['an array', [{ schemaVersion: '1.0' }]],
      ['an object without schemaVersion', { tasks: [] }],
      ['a numeric schemaVersion', { schemaVersion: 1 }],
    ] as const) {
      test(`${label} is not a content set`, () => {
        const report = validateContentSet(input);
        assert.deepEqual(ruleCodes(report), ['document.not-a-content-set']);
        assert.equal(report.issues[0]?.fieldPath, '');
        assert.equal('documentSchemaVersion' in report, false);
        assert.equal('languageCompleteness' in report, false);
      });
    }

    for (const [version, ruleCode] of [
      ['2.0', 'schema.unsupported-major-version'],
      ['0.9', 'schema.unsupported-major-version'],
      ['1.1', 'schema.unsupported-minor-version'],
      ['1', 'structure.invalid-value'],
      ['v1.0', 'structure.invalid-value'],
    ] as const) {
      test(`schemaVersion "${version}" stops with ${ruleCode}`, () => {
        const document = { schemaVersion: version, unknownRootKey: true };
        const report = validateContentSet(document);
        assert.deepEqual(ruleCodes(report), [ruleCode]);
        assert.equal(report.issues[0]?.fieldPath, '/schemaVersion');
      });
    }

    test('never throws for deeply nested or odd JSON values', () => {
      let nested: unknown = 'leaf';
      for (let depth = 0; depth < 2000; depth += 1) nested = [nested];
      const odd = [
        { schemaVersion: '1.0', languages: nested, packs: {}, categories: 'x', tasks: null },
        { schemaVersion: '1.0', languages: [null, 3], packs: [[]], categories: [{}], tasks: [1] },
      ];
      for (const input of odd) {
        const report = validateContentSet(input);
        assert.equal(report.isValid, false);
      }
    });
  });

  test('checks origin.source and machineTranslationProvider texts', () => {
    const document = minimal();
    document.tasks[0].origin.source = 'x'.repeat(201);
    document.packs[0].origin.source = '  ';
    document.packs[0].localizations.en.provenance.machineTranslationProvider = 'm'.repeat(101);
    const issues = validateContentSet(document).issues.map((issue) => [
      issue.ruleCode,
      issue.fieldPath,
      issue.expected,
      issue.actual,
    ]);
    assert.deepEqual(issues, [
      ['text.blank', '/packs/0/origin/source', undefined, undefined],
      [
        'text.too-long',
        '/packs/0/localizations/en/provenance/machineTranslationProvider',
        100,
        101,
      ],
      ['text.too-long', '/tasks/0/origin/source', 200, 201],
    ]);
  });

  test('issues use only the documented keys and omit optional ones instead of null', () => {
    const document = minimal();
    document.tasks[0].localizations.pl.body = '{gracz}, {timer:abc} Adresat: {losowy_gracz}.';
    document.categories[0].status = 'draft';
    const report = validateContentSet(document);
    assert.ok(report.issues.length > 0);
    for (const issue of report.issues) {
      for (const key of REQUIRED_ISSUE_KEYS) assert.ok(key in issue, key);
      for (const [key, value] of Object.entries(issue)) {
        assert.ok([...REQUIRED_ISSUE_KEYS, ...OPTIONAL_ISSUE_KEYS].includes(key), key);
        assert.notEqual(value, null, key);
        assert.notEqual(value, undefined, key);
      }
    }
    const syntaxIssue = report.issues.find((issue) => issue.ruleCode === 'tag.syntax');
    assert.equal(syntaxIssue?.textPosition, 9);
    assert.equal(syntaxIssue?.language, 'pl');
  });

  test('isValid is true exactly when there are no errors (warnings allowed)', () => {
    const document = minimal();
    document.tasks[0].status = 'draft';
    const report = validateContentSet(document);
    assert.deepEqual(ruleCodes(report), ['category.no-published-tasks']);
    assert.equal(report.errorCount, 0);
    assert.equal(report.warningCount, 1);
    assert.equal(report.isValid, true);
  });

  test('orders issues by element type, index, language, path and rule code', () => {
    const document = minimal();
    document.extensions = { bad: 1 };
    document.languages[0].nativeName = ' ';
    document.packs[0].localizations.pl.name = ' ';
    document.categories[0].localizations.en.description = ' ';
    document.categories[0].localizations.pl.description = ' ';
    document.tasks.unshift(structuredClone(document.tasks[0]));
    document.tasks[0].id = 'first-task';
    document.tasks[1].localizations.en.title = ' ';
    document.tasks[0].localizations.pl.title = ' ';
    const located = validateContentSet(document).issues.map(
      (issue: ValidationIssue) => `${issue.elementType} ${issue.fieldPath}`,
    );
    assert.deepEqual(located, [
      'contentSet /extensions/bad',
      'language /languages/0/nativeName',
      'pack /packs/0/localizations/pl/name',
      'category /categories/0/localizations/en/description',
      'category /categories/0/localizations/pl/description',
      'task /tasks/0/localizations/pl/title',
      'task /tasks/1/localizations/en/title',
    ]);
  });

  test('repeated runs produce byte-identical JSON', () => {
    const document = minimal();
    document.tasks[0].localizations.en.body = '{gracz} {timer:45} {nope}';
    const first = JSON.stringify(validateContentSet(document, { mode: 'release' }));
    const second = JSON.stringify(
      validateContentSet(structuredClone(document), { mode: 'release' }),
    );
    assert.equal(first, second);
  });

  describe('extensions', () => {
    const withExtensions = (): JsonObject =>
      readPackageJson<JsonObject>('tests/fixtures/valid/extensions.content-set.json');

    test('accepts namespaced keys with arbitrary JSON at root, pack, category and task', () => {
      const report = validateContentSet(withExtensions(), { mode: 'release' });
      assert.deepEqual(report.issues, []);
    });

    for (const [label, pick, pointer] of [
      ['root', (set: JsonObject) => set, ''],
      ['pack', (set: JsonObject) => set.packs[0], '/packs/0'],
      ['category', (set: JsonObject) => set.categories[0], '/categories/0'],
      ['task', (set: JsonObject) => set.tasks[0], '/tasks/0'],
    ] as const) {
      test(`rejects the same key outside extensions on the ${label}`, () => {
        const document = withExtensions();
        const element = pick(document);
        element['spinzy.panel'] = element.extensions['spinzy.panel'] ?? { moved: true };
        const report = validateContentSet(document);
        assert.deepEqual(ruleCodes(report), ['structure.unknown-field']);
        assert.equal(report.issues[0]?.fieldPath, `${pointer}/spinzy.panel`);
      });
    }
  });
});
