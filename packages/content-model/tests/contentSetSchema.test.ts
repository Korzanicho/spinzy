import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import type { ZodType } from 'zod';

import {
  categorySchema,
  contentSetSchema,
  languageSchema,
  packSchema,
  taskSchema,
} from '../src/contentSet/contentSetSchema.ts';
import { MINIMAL_CONTENT_SET_PATH, readPackageJson } from './testSupport.ts';

type JsonObject = Record<string, unknown>;
type Mutation = (element: JsonObject) => void;

interface SchemaCase {
  readonly field: string;
  readonly accepts: readonly [string, Mutation][];
  readonly rejects: readonly [string, Mutation][];
}

const minimal = readPackageJson<JsonObject>(MINIMAL_CONTENT_SET_PATH);

function firstElement(collection: 'packs' | 'categories' | 'tasks' | 'languages'): JsonObject {
  const elements = minimal[collection] as JsonObject[];
  return structuredClone(elements[0] as JsonObject);
}

function child(object: JsonObject, ...path: string[]): JsonObject {
  return path.reduce((current, key) => current[key] as JsonObject, object);
}

const set =
  (path: string[], value: unknown): Mutation =>
  (element) => {
    const parent = child(element, ...path.slice(0, -1));
    parent[path.at(-1) as string] = value;
  };

const remove =
  (path: string[]): Mutation =>
  (element) => {
    const parent = child(element, ...path.slice(0, -1));
    delete parent[path.at(-1) as string];
  };

function runCases(
  schemaName: string,
  schema: ZodType,
  createElement: () => JsonObject,
  cases: readonly SchemaCase[],
): void {
  describe(schemaName, () => {
    test('accepts the element of the minimal valid example', () => {
      const result = schema.safeParse(createElement());
      assert.ok(result.success, JSON.stringify(result.error?.issues));
    });

    for (const schemaCase of cases) {
      for (const [label, mutate] of schemaCase.accepts) {
        test(`${schemaCase.field}: accepts ${label}`, () => {
          const element = createElement();
          mutate(element);
          const result = schema.safeParse(element);
          assert.ok(result.success, JSON.stringify(result.error?.issues));
        });
      }
      for (const [label, mutate] of schemaCase.rejects) {
        test(`${schemaCase.field}: rejects ${label}`, () => {
          const element = createElement();
          mutate(element);
          assert.equal(schema.safeParse(element).success, false);
        });
      }
    }
  });
}

const commonElementCases: readonly SchemaCase[] = [
  {
    field: 'id',
    accepts: [
      ['3 characters', set(['id'], 'abc')],
      ['64 characters', set(['id'], 'a'.repeat(64))],
      ['hyphenated segments', set(['id'], 'late-night-snack-2')],
    ],
    rejects: [
      ['2 characters', set(['id'], 'ab')],
      ['65 characters', set(['id'], 'a'.repeat(65))],
      ['upper case and underscores', set(['id'], 'Bad_Id')],
      ['a leading hyphen', set(['id'], '-abc')],
      ['a number', set(['id'], 123)],
    ],
  },
  {
    field: 'revision',
    accepts: [['1', set(['revision'], 1)]],
    rejects: [
      ['0', set(['revision'], 0)],
      ['a fraction', set(['revision'], 1.5)],
      ['a missing value', remove(['revision'])],
    ],
  },
  {
    field: 'origin',
    accepts: [
      ['kind import with a source', set(['origin'], { kind: 'import', source: 'cards.csv' })],
      ['kind human without a source', set(['origin'], { kind: 'human' })],
    ],
    rejects: [
      ['an unknown kind', set(['origin'], { kind: 'robot' })],
      ['a non-string source', set(['origin'], { kind: 'ai', source: 7 })],
      ['an unknown key', set(['origin'], { kind: 'ai', model: 'x' })],
    ],
  },
  {
    field: 'status',
    accepts: [
      ['retired', set(['status'], 'retired')],
      ['in-review', set(['status'], 'in-review')],
    ],
    rejects: [['an unknown status', set(['status'], 'archived')]],
  },
  {
    field: 'extensions',
    accepts: [
      [
        'namespaced keys with arbitrary JSON values',
        set(['extensions'], { 'spinzy.panel': { anything: [1, { nested: true }] } }),
      ],
    ],
    rejects: [
      ['a key without a namespace', set(['extensions'], { panel: 1 })],
      ['an upper-case key', set(['extensions'], { 'Spinzy.panel': 1 })],
    ],
  },
  {
    field: 'unknown keys',
    accepts: [],
    rejects: [['an unknown top-level key', set(['color'], 'pink')]],
  },
];

function provenanceCases(localizationPath: string[]): SchemaCase {
  const provenance = [...localizationPath, 'provenance'];
  return {
    field: 'provenance',
    accepts: [
      [
        'a machine translation with a provider',
        set(provenance, {
          kind: 'machine-translation',
          sourceLanguage: 'en',
          machineTranslationProvider: 'mt-model',
          verification: 'unverified',
        }),
      ],
      [
        'an original declaring a source language (left to a semantic rule)',
        set(provenance, { kind: 'original', sourceLanguage: 'en', verification: 'unverified' }),
      ],
    ],
    rejects: [
      [
        'a machine translation without a provider',
        set(provenance, {
          kind: 'machine-translation',
          sourceLanguage: 'en',
          verification: 'unverified',
        }),
      ],
      [
        'a human translation without a source language',
        set(provenance, { kind: 'human-translation', verification: 'human-verified' }),
      ],
      [
        'a provider on a human translation',
        set(provenance, {
          kind: 'human-translation',
          sourceLanguage: 'en',
          machineTranslationProvider: 'mt-model',
          verification: 'human-verified',
        }),
      ],
      ['an unknown kind', set(provenance, { kind: 'auto', verification: 'unverified' })],
      [
        'an unknown verification status',
        set(provenance, { kind: 'original', verification: 'maybe' }),
      ],
    ],
  };
}

function localizationsCases(localizedField: string): SchemaCase {
  return {
    field: 'localizations',
    accepts: [],
    rejects: [
      ['an empty map', set(['localizations'], {})],
      [
        'an invalid language key',
        (element) => {
          const localizations = child(element, 'localizations');
          localizations.PL = localizations.pl;
        },
      ],
      [`a non-string ${localizedField}`, set(['localizations', 'pl', localizedField], 5)],
      [`a missing ${localizedField}`, remove(['localizations', 'pl', localizedField])],
      ['an unknown localization key', set(['localizations', 'pl', 'subtitle'], 'x')],
    ],
  };
}

runCases('languageSchema', languageSchema, () => firstElement('languages'), [
  {
    field: 'code',
    accepts: [['a three-letter code', set(['code'], 'deu')]],
    rejects: [
      ['an upper-case code', set(['code'], 'PL')],
      ['a full language name', set(['code'], 'polish')],
      ['a region subtag', set(['code'], 'pl-PL')],
    ],
  },
  {
    field: 'nativeName',
    accepts: [['any string (length is a semantic rule)', set(['nativeName'], 'Deutsch')]],
    rejects: [
      ['a number', set(['nativeName'], 1)],
      ['a missing value', remove(['nativeName'])],
    ],
  },
  { field: 'unknown keys', accepts: [], rejects: [['an unknown key', set(['flag'], 'pl')]] },
]);

runCases('packSchema', packSchema, () => firstElement('packs'), [
  ...commonElementCases,
  {
    field: 'accessPlan',
    accepts: [['sponsored', set(['accessPlan'], 'sponsored')]],
    rejects: [['an unknown plan', set(['accessPlan'], 'gold')]],
  },
  {
    field: 'availabilityWindow',
    accepts: [
      [
        'RFC 3339 date-times with offsets',
        set(['availabilityWindow'], {
          startsAt: '2026-12-31T18:00:00+01:00',
          endsAt: '2027-01-01T06:00:00Z',
        }),
      ],
    ],
    rejects: [
      [
        'a date without time',
        set(['availabilityWindow'], { startsAt: '2026-12-31', endsAt: '2027-01-01T06:00:00Z' }),
      ],
      [
        'a date-time without an offset',
        set(['availabilityWindow'], {
          startsAt: '2026-12-31T18:00:00',
          endsAt: '2027-01-01T06:00:00Z',
        }),
      ],
      ['a missing end', set(['availabilityWindow'], { startsAt: '2026-12-31T18:00:00Z' })],
    ],
  },
  localizationsCases('name'),
  localizationsCases('description'),
  provenanceCases(['localizations', 'en']),
]);

runCases('categorySchema', categorySchema, () => firstElement('categories'), [
  ...commonElementCases,
  {
    field: 'packId',
    accepts: [['another pack ID', set(['packId'], 'after-dark')]],
    rejects: [
      ['a malformed ID', set(['packId'], 'After Dark')],
      ['a missing value', remove(['packId'])],
    ],
  },
  {
    field: 'icon',
    accepts: [['party', set(['icon'], 'party')]],
    rejects: [['an unknown icon', set(['icon'], 'star')]],
  },
  {
    field: 'accent',
    accepts: [['lime', set(['accent'], 'lime')]],
    rejects: [['an unknown accent', set(['accent'], 'red')]],
  },
  {
    field: 'displayOrder',
    accepts: [['a positive integer', set(['displayOrder'], 7)]],
    rejects: [
      ['a negative number', set(['displayOrder'], -1)],
      ['a fraction', set(['displayOrder'], 1.5)],
    ],
  },
  {
    field: 'isAdultOnly',
    accepts: [['true', set(['isAdultOnly'], true)]],
    rejects: [
      ['a string', set(['isAdultOnly'], 'yes')],
      ['a missing value', remove(['isAdultOnly'])],
    ],
  },
  localizationsCases('name'),
  localizationsCases('description'),
  provenanceCases(['localizations', 'en']),
]);

runCases('taskSchema', taskSchema, () => firstElement('tasks'), [
  ...commonElementCases,
  {
    field: 'categoryId',
    accepts: [],
    rejects: [['a missing value', remove(['categoryId'])]],
  },
  {
    field: 'audience',
    accepts: [['everyone', set(['audience'], 'everyone')]],
    rejects: [['an unknown audience', set(['audience'], 'pair')]],
  },
  {
    field: 'intensity',
    accepts: [['daring', set(['intensity'], 'daring')]],
    rejects: [['an unknown intensity', set(['intensity'], 'extreme')]],
  },
  {
    field: 'isAdultOnly',
    accepts: [['true', set(['isAdultOnly'], true)]],
    rejects: [['a missing value', remove(['isAdultOnly'])]],
  },
  {
    field: 'referencesDrinking',
    accepts: [['true', set(['referencesDrinking'], true)]],
    rejects: [['a number', set(['referencesDrinking'], 1)]],
  },
  {
    field: 'minimumPlayers',
    accepts: [['2', set(['minimumPlayers'], 2)]],
    rejects: [
      ['1', set(['minimumPlayers'], 1)],
      ['a fraction', set(['minimumPlayers'], 2.5)],
    ],
  },
  {
    field: 'sourceLanguage',
    accepts: [['en', set(['sourceLanguage'], 'en')]],
    rejects: [
      ['a malformed code', set(['sourceLanguage'], 'POL')],
      ['a missing value', remove(['sourceLanguage'])],
    ],
  },
  {
    field: 'ongoing.endCondition',
    accepts: [
      [
        'a spin-count range',
        set(['ongoing'], { endCondition: { kind: 'spin-count', minSpins: 5, maxSpins: 10 } }),
      ],
      [
        'a fixed spin count',
        set(['ongoing'], { endCondition: { kind: 'spin-count', minSpins: 50, maxSpins: 50 } }),
      ],
      ['a duration', set(['ongoing'], { endCondition: { kind: 'duration', minutes: 120 } })],
    ],
    rejects: [
      [
        '0 spins',
        set(['ongoing'], { endCondition: { kind: 'spin-count', minSpins: 0, maxSpins: 3 } }),
      ],
      [
        '51 spins',
        set(['ongoing'], { endCondition: { kind: 'spin-count', minSpins: 1, maxSpins: 51 } }),
      ],
      ['0 minutes', set(['ongoing'], { endCondition: { kind: 'duration', minutes: 0 } })],
      ['121 minutes', set(['ongoing'], { endCondition: { kind: 'duration', minutes: 121 } })],
      ['an unknown kind', set(['ongoing'], { endCondition: { kind: 'rounds', rounds: 3 } })],
      [
        'minutes on a spin-count',
        set(['ongoing'], { endCondition: { kind: 'spin-count', minutes: 3 } }),
      ],
      ['a missing end condition', set(['ongoing'], {})],
    ],
  },
  {
    field: 'sponsorship',
    accepts: [['a sponsor name', set(['sponsorship'], { sponsorName: 'Example Partner' })]],
    rejects: [
      ['a missing sponsor name', set(['sponsorship'], {})],
      ['a non-string sponsor name', set(['sponsorship'], { sponsorName: 3 })],
    ],
  },
  localizationsCases('title'),
  localizationsCases('body'),
  {
    field: 'alternativeBody and endText',
    accepts: [
      ['an alternative body', set(['localizations', 'pl', 'alternativeBody'], 'Inaczej.')],
      ['an end text', set(['localizations', 'pl', 'endText'], 'Koniec.')],
    ],
    rejects: [
      ['a non-string alternative body', set(['localizations', 'pl', 'alternativeBody'], null)],
      ['a non-string end text', set(['localizations', 'pl', 'endText'], [])],
    ],
  },
  provenanceCases(['localizations', 'en']),
]);

runCases('contentSetSchema', contentSetSchema, () => structuredClone(minimal), [
  {
    field: 'schemaVersion',
    accepts: [],
    rejects: [
      ['a number', set(['schemaVersion'], 1)],
      ['a missing value', remove(['schemaVersion'])],
    ],
  },
  {
    field: 'languages',
    accepts: [],
    rejects: [
      ['an empty list', set(['languages'], [])],
      ['an invalid language', set(['languages'], [{ code: 'PL', nativeName: 'Polski' }])],
    ],
  },
  {
    field: 'packs, categories and tasks',
    accepts: [
      [
        'empty lists',
        (element) => {
          element.packs = [];
          element.categories = [];
          element.tasks = [];
        },
      ],
    ],
    rejects: [
      ['missing tasks', remove(['tasks'])],
      ['an invalid task', set(['tasks'], [{ id: 'x' }])],
    ],
  },
  {
    field: 'extensions',
    accepts: [['namespaced root extensions', set(['extensions'], { 'spinzy.export': { at: 1 } })]],
    rejects: [['a key without a namespace', set(['extensions'], { exportedAt: 1 })]],
  },
  {
    field: '$schema and unknown keys',
    accepts: [['no $schema', remove(['$schema'])]],
    rejects: [['an unknown root key', set(['comment'], 'x')]],
  },
]);
