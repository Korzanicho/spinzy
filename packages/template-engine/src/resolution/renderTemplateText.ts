import type {
  ParsedTemplateTag,
  TemplateTagParseResult,
} from '@spinzy/content-model/template-tags';

import { capitalizeFirstCodePoint, isSentenceStart } from './sentenceStart.ts';
import type {
  PersonBinding,
  PlayerTagName,
  ResolutionRequest,
  TagLanguageData,
} from './templateResolutionTypes.ts';

export interface RenderInput {
  readonly request: ResolutionRequest;
  readonly binding: PersonBinding;
  /** Checked to match the template language whenever a tag needs it. */
  readonly languageData: TagLanguageData;
  readonly playerNames: ReadonlyMap<string, string>;
}

type TagValue = (tag: ParsedTemplateTag, renderedSoFar: string, input: RenderInput) => string;

const playerName =
  (tagName: PlayerTagName): TagValue =>
  (_tag, _renderedSoFar, { binding, playerNames }) =>
    playerNames.get(binding[tagName] as string) as string;

const tagValues = {
  gracz: playerName('gracz'),
  losowy_gracz: playerName('losowy_gracz'),
  losowy_gracz_2: playerName('losowy_gracz_2'),
  nastepny_gracz: playerName('nastepny_gracz'),
  wszyscy: (_tag, renderedSoFar, { request, languageData }) =>
    isSentenceStart(renderedSoFar)
      ? capitalizeFirstCodePoint(languageData.everyoneWord, request.template.languageCode)
      : languageData.everyoneWord,
  timer: (tag, _renderedSoFar, { languageData }) =>
    languageData.timerLabel.replace('{seconds}', () => String(tag.parameter)),
  liczba_graczy: (_tag, _renderedSoFar, { request }) => String(request.game.players.length),
  numer_rundy: (_tag, _renderedSoFar, { request }) => String(request.game.roundNumber),
  sponsor: (_tag, _renderedSoFar, { request }) => request.template.sponsorName as string,
} satisfies Record<string, TagValue>;

/** Replaces every tag of a valid template with its value in one pass; values are never parsed. */
export function renderTemplateText(parsed: TemplateTagParseResult, input: RenderInput): string {
  const text = parsed.normalizedText;
  let rendered = '';
  let copiedUpTo = 0;
  for (const tag of parsed.tags) {
    rendered += text.slice(copiedUpTo, tag.sourceRange.start);
    rendered += tagValues[tag.name as keyof typeof tagValues](tag, rendered, input);
    copiedUpTo = tag.sourceRange.end;
  }
  return rendered + text.slice(copiedUpTo);
}
