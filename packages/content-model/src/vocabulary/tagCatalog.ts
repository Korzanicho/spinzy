import {
  taskAudiences,
  taskLocalizationTemplateFields,
  type TagPlacement,
  type TaskAudience,
  type TaskLocalizationTemplateField,
} from './closedLists.ts';
import { contentLimits } from './contentLimits.ts';

export interface LocalizedGuideText {
  readonly en: string;
  readonly pl: string;
}

export interface TemplateTagParameter {
  readonly kind: 'integer';
  readonly minimum: number;
  readonly maximum: number;
  readonly unit: 'seconds';
}

export interface TemplateTagDefinition {
  readonly name: string;
  readonly parameter: TemplateTagParameter | null;
  /** True for tags that name one player; every such tag in a task names a different player. */
  readonly designatesPlayer: boolean;
  readonly allowedAudiences: readonly TaskAudience[];
  readonly requiresSponsorship: boolean;
  readonly forbiddenInOngoing: boolean;
  readonly allowedFields: readonly TaskLocalizationTemplateField[];
  readonly maxOccurrencesPerText: number | null;
  readonly placement: TagPlacement;
  readonly description: LocalizedGuideText;
  readonly example: LocalizedGuideText;
}

const unrestrictedTag = {
  parameter: null,
  allowedAudiences: taskAudiences,
  requiresSponsorship: false,
  forbiddenInOngoing: false,
  allowedFields: taskLocalizationTemplateFields,
  maxOccurrencesPerText: null,
  designatesPlayer: false,
} as const;

export const tagCatalog: readonly TemplateTagDefinition[] = [
  {
    ...unrestrictedTag,
    name: 'gracz',
    designatesPlayer: true,
    allowedAudiences: ['single'],
    placement: 'base-form',
    description: {
      en: 'Name of the player whose turn it is.',
      pl: 'Imię osoby, której jest tura.',
    },
    example: { en: '{gracz}, tell a joke.', pl: '{gracz}, opowiedz dowcip.' },
  },
  {
    ...unrestrictedTag,
    name: 'losowy_gracz',
    designatesPlayer: true,
    placement: 'base-form',
    description: {
      en: 'Name of a random other player.',
      pl: 'Imię losowej innej osoby z ekipy.',
    },
    example: {
      en: '{gracz}, pick a song. Partner: {losowy_gracz}.',
      pl: '{gracz}, wybierz piosenkę. Partner do duetu: {losowy_gracz}.',
    },
  },
  {
    ...unrestrictedTag,
    name: 'losowy_gracz_2',
    designatesPlayer: true,
    placement: 'base-form',
    description: {
      en: 'Name of a second random player, different from {losowy_gracz}.',
      pl: 'Imię drugiej losowej osoby, innej niż {losowy_gracz}.',
    },
    example: {
      en: 'Duel: {losowy_gracz} vs {losowy_gracz_2}.',
      pl: 'Pojedynek: {losowy_gracz} kontra {losowy_gracz_2}.',
    },
  },
  {
    ...unrestrictedTag,
    name: 'nastepny_gracz',
    designatesPlayer: true,
    placement: 'base-form',
    description: {
      en: 'Name of the player whose turn comes next.',
      pl: 'Imię osoby, która ma następną turę.',
    },
    example: {
      en: 'Judge of this round: {nastepny_gracz}.',
      pl: 'Sędzia tej rundy: {nastepny_gracz}.',
    },
  },
  {
    ...unrestrictedTag,
    name: 'wszyscy',
    placement: 'base-form',
    description: {
      en: 'The whole group (rendered as a group label, e.g. "Everyone").',
      pl: 'Cała ekipa (wstawiane jako nazwa grupy, np. „Wszyscy”).',
    },
    example: { en: '{wszyscy}: cheers!', pl: '{wszyscy}: na zdrowie!' },
  },
  {
    ...unrestrictedTag,
    name: 'timer',
    parameter: {
      kind: 'integer',
      minimum: contentLimits.timerSeconds.minimum,
      maximum: contentLimits.timerSeconds.maximum,
      unit: 'seconds',
    },
    forbiddenInOngoing: true,
    allowedFields: ['body', 'alternativeBody'],
    maxOccurrencesPerText: 1,
    placement: 'standalone',
    description: {
      en: 'Countdown timer with the given number of seconds; makes the task timed.',
      pl: 'Odliczanie podanej liczby sekund; czyni zadanie zadaniem na czas.',
    },
    example: { en: 'Name ten car brands. {timer:30}', pl: 'Wymień dziesięć marek aut. {timer:30}' },
  },
  {
    ...unrestrictedTag,
    name: 'liczba_graczy',
    placement: 'agreement-neutral-number',
    description: {
      en: 'Number of players in the game.',
      pl: 'Liczba osób w grze.',
    },
    example: { en: 'Players: {liczba_graczy}.', pl: 'Liczba graczy: {liczba_graczy}.' },
  },
  {
    ...unrestrictedTag,
    name: 'numer_rundy',
    placement: 'agreement-neutral-number',
    description: {
      en: 'Number of the current round.',
      pl: 'Numer bieżącej rundy.',
    },
    example: {
      en: 'Round {numer_rundy}: switch seats.',
      pl: 'Runda {numer_rundy}: zamiana miejsc.',
    },
  },
  {
    ...unrestrictedTag,
    name: 'sponsor',
    requiresSponsorship: true,
    placement: 'base-form',
    description: {
      en: 'Sponsor name from the task sponsorship; only in sponsored tasks.',
      pl: 'Nazwa sponsora z danych sponsoringu zadania; tylko w zadaniach sponsorowanych.',
    },
    example: { en: 'Sponsor: {sponsor}.', pl: 'Sponsor: {sponsor}.' },
  },
];

export function findTagDefinition(name: string): TemplateTagDefinition | undefined {
  return tagCatalog.find((tag) => tag.name === name);
}
