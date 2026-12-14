import type { Category, Language, Pack, Task } from '../contentSet/contentSetTypes.ts';
import {
  parseTemplateTags,
  type TemplateTagParseResult,
} from '../templateTags/parseTemplateTags.ts';
import {
  IssueCollector,
  joinPointer,
  type IssueDetails,
  type ValidationElementType,
  type ValidationMode,
} from './validationReport.ts';
import type { ValidationRuleCode } from './validationRuleCodes.ts';

export type CatalogElementType = Exclude<ValidationElementType, 'contentSet'>;

/** Lenient view of one array element, available even when it is structurally invalid. */
export interface ElementEntry<Parsed> {
  readonly elementType: CatalogElementType;
  readonly index: number;
  readonly pointer: string;
  readonly id?: string;
  readonly status?: string;
  readonly parentId?: string;
  /** Set only when the element passed its structure schema. */
  readonly parsed?: Parsed;
}

export interface ParsedEntry<Parsed> extends ElementEntry<Parsed> {
  readonly parsed: Parsed;
}

export interface ContentSetEntries {
  readonly languages: readonly ElementEntry<Language>[];
  readonly packs: readonly ElementEntry<Pack>[];
  readonly categories: readonly ElementEntry<Category>[];
  readonly tasks: readonly ElementEntry<Task>[];
}

export const COLLECTION_BY_TYPE: Record<CatalogElementType, string> = {
  language: 'languages',
  pack: 'packs',
  category: 'categories',
  task: 'tasks',
};

export class ValidationContext {
  readonly collector = new IssueCollector();
  readonly declaredLanguages: ReadonlySet<string>;
  private readonly tagParseCache = new Map<string, TemplateTagParseResult>();
  private readonly entriesById = new Map<string, ElementEntry<unknown>[]>();

  readonly mode: ValidationMode;
  readonly languages: readonly ElementEntry<Language>[];
  readonly packs: readonly ElementEntry<Pack>[];
  readonly categories: readonly ElementEntry<Category>[];
  readonly tasks: readonly ElementEntry<Task>[];

  constructor(mode: ValidationMode, elements: ContentSetEntries) {
    this.mode = mode;
    ({
      languages: this.languages,
      packs: this.packs,
      categories: this.categories,
      tasks: this.tasks,
    } = elements);
    this.declaredLanguages = new Set(
      this.languages.flatMap((entry) => (entry.id === undefined ? [] : [entry.id])),
    );
    for (const entry of [...this.packs, ...this.categories, ...this.tasks]) {
      if (entry.id === undefined) continue;
      const key = `${entry.elementType}:${entry.id}`;
      this.entriesById.set(key, [...(this.entriesById.get(key) ?? []), entry]);
    }
  }

  /** All entries of a type registered under an ID, in document order. */
  entriesWithId(elementType: CatalogElementType, id: string): readonly ElementEntry<unknown>[] {
    return this.entriesById.get(`${elementType}:${id}`) ?? [];
  }

  parseTags(text: string): TemplateTagParseResult {
    let result = this.tagParseCache.get(text);
    if (!result) {
      result = parseTemplateTags(text);
      this.tagParseCache.set(text, result);
    }
    return result;
  }

  report(
    ruleCode: ValidationRuleCode,
    entry: ElementEntry<unknown>,
    fieldSegments: readonly (string | number)[],
    problem: string,
    details: IssueDetails & { readonly language?: string } = {},
  ): void {
    const { language, ...issueDetails } = details;
    this.collector.report(
      ruleCode,
      {
        elementType: entry.elementType,
        ...(entry.id === undefined ? {} : { elementId: entry.id }),
        ...(language === undefined ? {} : { language }),
        fieldPath: joinPointer(entry.pointer, ...fieldSegments),
      },
      problem,
      issueDetails,
    );
  }
}

export function parsedEntries<Parsed>(
  entries: readonly ElementEntry<Parsed>[],
): ParsedEntry<Parsed>[] {
  return entries.filter((entry): entry is ParsedEntry<Parsed> => entry.parsed !== undefined);
}

export type SemanticRule = (context: ValidationContext) => void;

export function quoteList(values: Iterable<string>): string {
  const list = [...values];
  return list.length === 0 ? '(none)' : list.map((value) => `"${value}"`).join(', ');
}
