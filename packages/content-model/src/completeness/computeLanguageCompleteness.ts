import type { Category, ContentSet, Pack, Task } from '../contentSet/contentSetTypes.ts';
import { findAvailableLanguages } from '../tasks/describeTask.ts';

export interface ElementCompleteness {
  readonly total: number;
  readonly localized: number;
  readonly verified: number;
  readonly localizedPercent: number;
  readonly verifiedPercent: number;
}

export interface TaskCompleteness {
  readonly total: number;
  readonly localized: number;
  readonly available: number;
  readonly verified: number;
  readonly localizedPercent: number;
  readonly verifiedPercent: number;
}

/** Per-language progress over non-retired elements (data-model.md LanguageCompleteness). */
export interface LanguageCompleteness {
  readonly language: string;
  readonly nativeName: string;
  readonly packs: ElementCompleteness;
  readonly categories: ElementCompleteness;
  readonly tasks: TaskCompleteness;
}

export type CompletenessInput = Pick<ContentSet, 'languages' | 'packs' | 'categories' | 'tasks'>;

type Element = Pack | Category | Task;

const VERIFIED_STATUSES: ReadonlySet<string> = new Set(['auto-verified', 'human-verified']);

function percent(part: number, total: number): number {
  return total === 0 ? 100 : Math.round((part * 1000) / total) / 10;
}

function countLocalizations(elements: readonly Element[], language: string) {
  const localizations = elements.flatMap((element) => {
    const localization = (
      element.localizations as Partial<Record<string, Element['localizations'][string]>>
    )[language];
    return localization === undefined ? [] : [localization];
  });
  const verified = localizations.filter((localization) =>
    VERIFIED_STATUSES.has(localization.provenance.verification),
  ).length;
  return { total: elements.length, localized: localizations.length, verified };
}

function elementCompleteness(elements: readonly Element[], language: string): ElementCompleteness {
  const { total, localized, verified } = countLocalizations(elements, language);
  return {
    total,
    localized,
    verified,
    localizedPercent: percent(localized, total),
    verifiedPercent: percent(verified, total),
  };
}

function availableLanguagesByTask(contentSet: CompletenessInput, tasks: readonly Task[]) {
  const categories = new Map(contentSet.categories.map((category) => [category.id, category]));
  const packs = new Map(contentSet.packs.map((pack) => [pack.id, pack]));
  return tasks.map((task) => {
    const category = categories.get(task.categoryId);
    const pack = category === undefined ? undefined : packs.get(category.packId);
    return new Set(
      category === undefined || pack === undefined
        ? []
        : findAvailableLanguages(task, category, pack),
    );
  });
}

const notRetired = <Value extends Element>(elements: readonly Value[]) =>
  elements.filter((element) => element.status !== 'retired');

/** Localization, availability and verification progress for every declared language, in declaration order. */
export function computeLanguageCompleteness(contentSet: CompletenessInput): LanguageCompleteness[] {
  const packs = notRetired(contentSet.packs);
  const categories = notRetired(contentSet.categories);
  const tasks = notRetired(contentSet.tasks);
  const availability = availableLanguagesByTask(contentSet, tasks);
  return contentSet.languages.map(({ code, nativeName }) => {
    const { total, localized, verified } = countLocalizations(tasks, code);
    return {
      language: code,
      nativeName,
      packs: elementCompleteness(packs, code),
      categories: elementCompleteness(categories, code),
      tasks: {
        total,
        localized,
        available: availability.filter((languages) => languages.has(code)).length,
        verified,
        localizedPercent: percent(localized, total),
        verifiedPercent: percent(verified, total),
      },
    };
  });
}
