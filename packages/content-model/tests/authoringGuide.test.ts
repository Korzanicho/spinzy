import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { tagPlacements } from '../src/vocabulary/closedLists.ts';
import { tagCatalog } from '../src/vocabulary/tagCatalog.ts';
import { readPackageFile } from './testSupport.ts';

const GUIDES = [
  { language: 'en', path: 'docs/authoring-guide.en.md', tagPositionsHeading: '## Tag positions' },
  { language: 'pl', path: 'docs/authoring-guide.pl.md', tagPositionsHeading: '## Pozycje tagów' },
] as const;

const GENERATED_SECTIONS = ['tags', 'limits', 'closed-lists'];
const CORRECTION_PAIR = /❌.*→.*✅/;

function generatedSection(guide: string, section: string): string {
  const start = guide.indexOf(`<!-- generated:${section} -->`);
  const end = guide.indexOf(`<!-- /generated:${section} -->`);
  assert.ok(start >= 0 && end > start, `missing generated:${section} markers`);
  return guide.slice(start, end);
}

function markdownSection(guide: string, heading: string): string {
  const start = guide.indexOf(`\n${heading}\n`);
  assert.ok(start >= 0, `missing "${heading}" section`);
  const level = heading.split(' ')[0] ?? '##';
  const next = guide.indexOf(`\n${level} `, start + heading.length + 1);
  return guide.slice(start, next < 0 ? undefined : next);
}

for (const { language, path, tagPositionsHeading } of GUIDES) {
  describe(path, () => {
    const guide = readPackageFile(path);

    test('contains every generated section', () => {
      for (const section of GENERATED_SECTIONS) {
        assert.ok(generatedSection(guide, section).split('\n').length > 3, section);
      }
    });

    test('lists every catalog tag with its description and example', () => {
      const tags = generatedSection(guide, 'tags');
      for (const tag of tagCatalog) {
        const row = tags.split('\n').find((line) => line.startsWith(`| \`{${tag.name}`));
        assert.ok(row, tag.name);
        assert.ok(row.includes(tag.description[language]), `${tag.name} description`);
        assert.ok(row.includes(tag.example[language]), `${tag.name} example`);
      }
    });

    test('shows an allowed and a forbidden example for every tag placement', () => {
      const positions = markdownSection(guide, tagPositionsHeading);
      for (const placement of tagPlacements) {
        const subsection = markdownSection(positions, `### \`${placement}\``);
        assert.match(subsection, /✅/, `${placement} allowed`);
        assert.match(subsection, /❌/, `${placement} forbidden`);
      }
    });

    test('links the schema and the versioning document', () => {
      assert.ok(guide.includes('../schema/content-set.v1.schema.json'));
      assert.ok(guide.includes('schema-versioning.md'));
    });
  });
}

test('the Polish guide gives at least five gender-neutral corrections', () => {
  const section = markdownSection(
    readPackageFile('docs/authoring-guide.pl.md'),
    '## Pisanie neutralne rodzajowo',
  );
  const pairs = section.split('\n').filter((line) => CORRECTION_PAIR.test(line));
  assert.ok(pairs.length >= 5, `found ${pairs.length} pairs`);
});
