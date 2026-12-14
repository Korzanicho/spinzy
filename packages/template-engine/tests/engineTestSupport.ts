import type { TemplateContext } from '@spinzy/content-model/template-tags';

import {
  createSeededRandomSource,
  findTagLanguageData,
  resolveTaskTemplate,
  type GameContext,
  type PersonBinding,
  type Player,
  type RandomSource,
  type ResolutionRequest,
  type TagLanguageData,
  type TemplateResolution,
} from '../src/index.ts';

export const ania: Player = { id: 'p1', name: 'Ania' };
export const bartek: Player = { id: 'p2', name: 'Bartek' };
export const celina: Player = { id: 'p3', name: 'Celina' };
export const darek: Player = { id: 'p4', name: 'Darek' };
export const fourPlayers: readonly Player[] = [ania, bartek, celina, darek];

export function makePlayers(count: number): Player[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `p${index + 1}`,
    name: `Player ${index + 1}`,
  }));
}

export function bodyContext(overrides: Partial<TemplateContext> = {}): TemplateContext {
  return { audience: 'single', field: 'body', isSponsored: false, isOngoing: false, ...overrides };
}

export function requireLanguageData(languageCode: string): TagLanguageData {
  const data = findTagLanguageData(languageCode);
  if (!data) throw new Error(`no language data for ${languageCode}`);
  return data;
}

export interface ResolveOptions {
  readonly context?: Partial<TemplateContext>;
  readonly languageCode?: string;
  readonly languageData?: TagLanguageData | null;
  readonly sponsorName?: string;
  readonly game?: Partial<GameContext>;
  readonly randomSource?: RandomSource;
  readonly personBinding?: PersonBinding;
}

export function buildRequest(text: string, options: ResolveOptions = {}): ResolutionRequest {
  const languageCode = options.languageCode ?? 'pl';
  const languageData =
    options.languageData === null
      ? undefined
      : (options.languageData ?? findTagLanguageData(languageCode));
  return {
    template: {
      text,
      languageCode,
      context: bodyContext(options.context),
      ...(options.sponsorName === undefined ? {} : { sponsorName: options.sponsorName }),
    },
    ...(languageData === undefined ? {} : { languageData }),
    game: { players: fourPlayers, drawnPlayerId: 'p1', roundNumber: 1, ...options.game },
    randomSource: options.randomSource ?? createSeededRandomSource(1),
    ...(options.personBinding === undefined ? {} : { personBinding: options.personBinding }),
  };
}

export function resolve(text: string, options: ResolveOptions = {}): TemplateResolution {
  return resolveTaskTemplate(buildRequest(text, options));
}

export function resolvedText(text: string, options: ResolveOptions = {}): string {
  const result = resolve(text, options);
  if (result.kind !== 'resolved') {
    throw new Error(`expected a resolved result, got ${JSON.stringify(result.issues)}`);
  }
  return result.text;
}

/** Random source returning the given values in order and counting calls. */
export function sequenceRandomSource(values: readonly number[]): RandomSource & {
  readonly calls: () => number;
} {
  let index = 0;
  const source = () => {
    const value = values[index % values.length] ?? 0;
    index += 1;
    return value;
  };
  return Object.assign(source, { calls: () => index });
}

export function failingRandomSource(): RandomSource {
  return () => {
    throw new Error('randomSource must not be called');
  };
}
