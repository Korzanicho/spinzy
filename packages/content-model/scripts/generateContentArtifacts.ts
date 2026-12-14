import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { z } from 'zod';

import { contentSetSchema } from '../src/contentSet/contentSetSchema.ts';
import { SUPPORTED_SCHEMA_VERSION, formatSchemaVersion } from '../src/schemaVersion.ts';
import * as closedLists from '../src/vocabulary/closedLists.ts';
import { GAME_MINIMUM_PLAYERS, contentLimits } from '../src/vocabulary/contentLimits.ts';
import { tagCatalog } from '../src/vocabulary/tagCatalog.ts';
import { renderGuideSections, type GuideLanguage } from './renderGuideSections.ts';

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const schemaMajor = SUPPORTED_SCHEMA_VERSION.major;

export const CONTENT_SET_SCHEMA_PATH = `schema/content-set.v${schemaMajor}.schema.json`;
export const CONTENT_VOCABULARY_PATH = `schema/content-vocabulary.v${schemaMajor}.json`;
const GUIDE_LANGUAGES: readonly GuideLanguage[] = ['en', 'pl'];
const guidePath = (language: GuideLanguage) => `docs/authoring-guide.${language}.md`;

function toJsonFile(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function buildJsonSchema(): unknown {
  const generated = z.toJSONSchema(contentSetSchema, { target: 'draft-2020-12' });
  const { $schema, ...rest } = generated;
  return {
    $schema,
    $id: `urn:spinzy:schema:content-set:v${schemaMajor}`,
    title: `Spinzy content set, schema version ${formatSchemaVersion(SUPPORTED_SCHEMA_VERSION)}`,
    ...rest,
  };
}

function buildVocabulary(): unknown {
  const lists = Object.fromEntries(
    Object.entries(closedLists).filter(([, value]) => Array.isArray(value)),
  );
  return {
    schemaVersion: formatSchemaVersion(SUPPORTED_SCHEMA_VERSION),
    gameMinimumPlayers: GAME_MINIMUM_PLAYERS,
    contentLimits,
    closedLists: lists,
    patterns: {
      elementId: closedLists.ELEMENT_ID_PATTERN.source,
      languageCode: closedLists.LANGUAGE_CODE_PATTERN.source,
      extensionKey: closedLists.EXTENSION_KEY_PATTERN.source,
    },
    tagCatalog,
  };
}

function buildGuide(language: GuideLanguage): [string, string] {
  const path = guidePath(language);
  const guide = readFileSync(join(packageRoot, path), 'utf8');
  return [path, renderGuideSections(guide, language, path)];
}

/** Every generated artifact keyed by its path relative to the package root. */
export function buildContentArtifacts(): Map<string, string> {
  return new Map([
    [CONTENT_SET_SCHEMA_PATH, toJsonFile(buildJsonSchema())],
    [CONTENT_VOCABULARY_PATH, toJsonFile(buildVocabulary())],
    ...GUIDE_LANGUAGES.map(buildGuide),
  ]);
}

function writeContentArtifacts(): void {
  for (const [relativePath, content] of buildContentArtifacts()) {
    const absolutePath = join(packageRoot, relativePath);
    mkdirSync(dirname(absolutePath), { recursive: true });
    writeFileSync(absolutePath, content);
    console.log(`Wrote ${relativePath}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) writeContentArtifacts();
