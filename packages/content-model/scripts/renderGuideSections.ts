import * as closedLists from '../src/vocabulary/closedLists.ts';
import { contentLimits } from '../src/vocabulary/contentLimits.ts';
import { tagCatalog, type TemplateTagDefinition } from '../src/vocabulary/tagCatalog.ts';

export type GuideLanguage = 'en' | 'pl';

const guideLabels = {
  en: {
    tagHeader: [
      'Tag',
      'Parameter',
      'Person',
      'Audiences',
      'Placement',
      'Constraints',
      'Meaning',
      'Example',
    ],
    limitHeader: ['Limit', 'Value'],
    listHeader: ['List', 'Allowed values'],
    none: '—',
    yes: 'yes',
    seconds: (minimum: number, maximum: number) => `integer ${minimum}–${maximum} s`,
    onlyIn: (fields: string) => `only in ${fields}`,
    maxPerText: (count: number) => `at most ${count} per text`,
    notInOngoing: 'not in ongoing tasks',
    sponsoredOnly: 'only in sponsored tasks',
    maxLength: (value: number) => `length ≤ ${value}`,
    minLength: (value: number) => `length ≥ ${value}`,
    minimum: (value: number) => `value ≥ ${value}`,
    maximum: (value: number) => `value ≤ ${value}`,
  },
  pl: {
    tagHeader: [
      'Tag',
      'Parametr',
      'Osoba',
      'Odbiorcy',
      'Pozycja',
      'Ograniczenia',
      'Znaczenie',
      'Przykład',
    ],
    limitHeader: ['Limit', 'Wartość'],
    listHeader: ['Lista', 'Dozwolone wartości'],
    none: '—',
    yes: 'tak',
    seconds: (minimum: number, maximum: number) => `liczba całkowita ${minimum}–${maximum} s`,
    onlyIn: (fields: string) => `tylko w ${fields}`,
    maxPerText: (count: number) => `najwyżej ${count} w tekście`,
    notInOngoing: 'nie w zadaniach trwałych',
    sponsoredOnly: 'tylko w zadaniach sponsorowanych',
    maxLength: (value: number) => `długość ≤ ${value}`,
    minLength: (value: number) => `długość ≥ ${value}`,
    minimum: (value: number) => `wartość ≥ ${value}`,
    maximum: (value: number) => `wartość ≤ ${value}`,
  },
} as const;

type GuideLabels = (typeof guideLabels)[GuideLanguage];

const code = (value: string | number) => `\`${value}\``;
const codeList = (values: readonly (string | number)[]) => values.map(code).join(', ');

function table(header: readonly string[], rows: readonly (readonly string[])[]): string {
  return [header, header.map(() => '---'), ...rows]
    .map((cells) => `| ${cells.join(' | ')} |`)
    .join('\n');
}

function tagConstraints(tag: TemplateTagDefinition, labels: GuideLabels): string {
  const constraints = [
    tag.allowedFields.length < closedLists.taskLocalizationTemplateFields.length
      ? labels.onlyIn(codeList(tag.allowedFields))
      : undefined,
    tag.maxOccurrencesPerText === null ? undefined : labels.maxPerText(tag.maxOccurrencesPerText),
    tag.forbiddenInOngoing ? labels.notInOngoing : undefined,
    tag.requiresSponsorship ? labels.sponsoredOnly : undefined,
  ].filter((constraint) => constraint !== undefined);
  return constraints.length === 0 ? labels.none : constraints.join('; ');
}

function renderTags(language: GuideLanguage): string {
  const labels = guideLabels[language];
  return table(
    labels.tagHeader,
    tagCatalog.map((tag) => [
      code(tag.parameter === null ? `{${tag.name}}` : `{${tag.name}:N}`),
      tag.parameter === null
        ? labels.none
        : labels.seconds(tag.parameter.minimum, tag.parameter.maximum),
      tag.designatesPlayer ? labels.yes : labels.none,
      codeList(tag.allowedAudiences),
      code(tag.placement),
      tagConstraints(tag, labels),
      tag.description[language],
      code(tag.example[language]),
    ]),
  );
}

function describeLimit(limit: Readonly<Record<string, number>>, labels: GuideLabels): string {
  const parts = [
    limit.minLength === undefined ? undefined : labels.minLength(limit.minLength),
    limit.maxLength === undefined ? undefined : labels.maxLength(limit.maxLength),
    limit.minimum === undefined ? undefined : labels.minimum(limit.minimum),
    limit.maximum === undefined ? undefined : labels.maximum(limit.maximum),
  ].filter((part) => part !== undefined);
  return parts.join(', ');
}

function renderLimits(language: GuideLanguage): string {
  const labels = guideLabels[language];
  return table(
    labels.limitHeader,
    Object.entries(contentLimits).map(([name, limit]) => [
      code(name),
      describeLimit(limit, labels),
    ]),
  );
}

function renderClosedLists(language: GuideLanguage): string {
  const lists = Object.entries(closedLists).flatMap(([name, values]) =>
    Array.isArray(values) ? [[name, values as readonly string[]] as const] : [],
  );
  return table(
    guideLabels[language].listHeader,
    lists.map(([name, values]) => [code(name), codeList(values)]),
  );
}

const sectionRenderers = {
  tags: renderTags,
  limits: renderLimits,
  'closed-lists': renderClosedLists,
} as const;

/** Rewrites every `<!-- generated:<section> -->` block of a guide from the vocabulary (FR-038). */
export function renderGuideSections(guide: string, language: GuideLanguage, path: string): string {
  let result = guide;
  for (const [section, render] of Object.entries(sectionRenderers)) {
    const start = `<!-- generated:${section} -->`;
    const end = `<!-- /generated:${section} -->`;
    const startIndex = result.indexOf(start);
    const endIndex = result.indexOf(end);
    if (startIndex < 0 || endIndex < startIndex) {
      throw new Error(`${path} lacks the ${start} … ${end} markers.`);
    }
    result = `${result.slice(0, startIndex + start.length)}\n${render(language)}\n${result.slice(endIndex)}`;
  }
  return result;
}
