import type {
  TemplateContext,
  TemplateIssueCode,
  TemplateTagIssue,
} from '@spinzy/content-model/template-tags';

export interface Player {
  readonly id: string;
  /** Inserted literally into the card text. */
  readonly name: string;
}

export interface GameContext {
  /** In game order; the length is the player count. */
  readonly players: readonly Player[];
  /** Player drawn for a single task; anchors `{gracz}` and `{nastepny_gracz}`. */
  readonly drawnPlayerId?: string;
  /** Player whose turn it is in an everyone task; anchors `{nastepny_gracz}`. */
  readonly currentTurnPlayerId?: string;
  readonly roundNumber: number;
}

export interface TaskTemplate {
  readonly text: string;
  readonly languageCode: string;
  readonly context: TemplateContext;
  readonly sponsorName?: string;
}

export interface TagLanguageData {
  readonly languageCode: string;
  /** Lower-case mid-sentence form of the whole-group word. */
  readonly everyoneWord: string;
  /** Contains `{seconds}` exactly once. */
  readonly timerLabel: string;
}

export type PlayerTagName = 'gracz' | 'losowy_gracz' | 'losowy_gracz_2' | 'nastepny_gracz';

/** Player tag → player id; all ids distinct. */
export type PersonBinding = Readonly<Partial<Record<PlayerTagName, string>>>;

/** Returns a number in `[0, 1)`. */
export type RandomSource = () => number;

export interface ResolutionRequest {
  readonly template: TaskTemplate;
  readonly languageData?: TagLanguageData;
  readonly game: GameContext;
  readonly randomSource: RandomSource;
  readonly personBinding?: PersonBinding;
}

export type EngineIssueCode =
  | TemplateIssueCode
  | 'tag.value-missing'
  | 'game.not-enough-players'
  | 'game.invalid-context'
  | 'binding.player-not-in-game'
  | 'language.tag-data-missing';

export type EngineIssue = TemplateTagIssue<EngineIssueCode>;

export type TemplateResolution =
  | {
      readonly kind: 'resolved';
      readonly text: string;
      readonly personBinding: PersonBinding;
      readonly timerSeconds?: number;
    }
  | { readonly kind: 'unresolvable'; readonly issues: readonly EngineIssue[] };

export type Playability =
  | { readonly kind: 'playable'; readonly minimumPlayers: number }
  | {
      readonly kind: 'not-playable';
      readonly minimumPlayers: number;
      readonly issues: readonly EngineIssue[];
    };
