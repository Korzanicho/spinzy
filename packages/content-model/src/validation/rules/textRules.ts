import { countVisibleCharacters, isBlankText } from '../countVisibleCharacters.ts';
import { contentLimits } from '../../vocabulary/contentLimits.ts';
import {
  parsedEntries,
  type ElementEntry,
  type SemanticRule,
  type ValidationContext,
} from '../validationContext.ts';
import { allLocalizations } from './localizedElements.ts';

interface CheckedText {
  readonly entry: ElementEntry<unknown>;
  readonly path: readonly string[];
  readonly text: string | undefined;
  readonly maxLength: number;
  readonly label: string;
  readonly language?: string;
}

function checkText(context: ValidationContext, checked: CheckedText): void {
  const { entry, path, text, maxLength, label, language } = checked;
  if (text === undefined) return;
  const languageDetail = language === undefined ? {} : { language };
  if (isBlankText(text)) {
    context.report(
      'text.blank',
      entry,
      path,
      `${label} is empty; write the text or remove the field if it is optional.`,
      languageDetail,
    );
    return;
  }
  const length = countVisibleCharacters(text);
  if (length <= maxLength) return;
  context.report(
    'text.too-long',
    entry,
    path,
    `${label} has ${length} visible characters, more than the limit of ${maxLength}; shorten it by ${length - maxLength}.`,
    { expected: maxLength, actual: length, ...languageDetail },
  );
}

const limits = contentLimits;

const textLengthAndBlankness: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.languages)) {
    checkText(context, {
      entry,
      path: ['nativeName'],
      text: entry.parsed.nativeName,
      maxLength: limits.languageNativeName.maxLength,
      label: 'native name',
    });
  }
  const originHolders = [
    ...parsedEntries(context.packs),
    ...parsedEntries(context.categories),
    ...parsedEntries(context.tasks),
  ];
  for (const entry of originHolders) {
    checkText(context, {
      entry,
      path: ['origin', 'source'],
      text: entry.parsed.origin.source,
      maxLength: limits.originSource.maxLength,
      label: 'origin source',
    });
  }
  for (const { entry, language, localization } of allLocalizations(context)) {
    const { provenance } = localization;
    if (provenance.kind !== 'machine-translation') continue;
    checkText(context, {
      entry,
      language,
      path: ['localizations', language, 'provenance', 'machineTranslationProvider'],
      text: provenance.machineTranslationProvider,
      maxLength: limits.machineTranslationProvider.maxLength,
      label: 'machine translation provider',
    });
  }
  const nameLimits = [
    [parsedEntries(context.packs), limits.packName, limits.packDescription],
    [parsedEntries(context.categories), limits.categoryName, limits.categoryDescription],
  ] as const;
  for (const [entries, nameLimit, descriptionLimit] of nameLimits) {
    for (const entry of entries) {
      for (const [language, localization] of Object.entries(entry.parsed.localizations)) {
        const base = { entry, language } as const;
        checkText(context, {
          ...base,
          path: ['localizations', language, 'name'],
          text: localization.name,
          maxLength: nameLimit.maxLength,
          label: 'name',
        });
        checkText(context, {
          ...base,
          path: ['localizations', language, 'description'],
          text: localization.description,
          maxLength: descriptionLimit.maxLength,
          label: 'description',
        });
      }
    }
  }
  for (const entry of parsedEntries(context.tasks)) {
    const task = entry.parsed;
    checkText(context, {
      entry,
      path: ['sponsorship', 'sponsorName'],
      text: task.sponsorship?.sponsorName,
      maxLength: limits.sponsorName.maxLength,
      label: 'sponsor name',
    });
    for (const [language, localization] of Object.entries(task.localizations)) {
      const fields = [
        ['title', localization.title, limits.taskTitle],
        ['body', localization.body, limits.taskBody],
        ['alternativeBody', localization.alternativeBody, limits.taskAlternativeBody],
        ['endText', localization.endText, limits.taskEndText],
      ] as const;
      for (const [field, text, limit] of fields) {
        checkText(context, {
          entry,
          language,
          path: ['localizations', language, field],
          text,
          maxLength: limit.maxLength,
          label: field,
        });
      }
    }
  }
};

export const textRules: readonly SemanticRule[] = [textLengthAndBlankness];
