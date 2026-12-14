import { formatTag, type TemplateTagIssue } from './findTemplateTagIssues.ts';
import { parseTemplateTags, type TemplateTagParseResult } from './parseTemplateTags.ts';

const FIRST = 'losowy_gracz';
const SECOND = 'losowy_gracz_2';

export interface LocatedTemplateTagIssue {
  /** Index into the given texts of the text that holds the issue. */
  readonly textIndex: number;
  readonly issue: TemplateTagIssue;
}

/** Same as {@link findSecondRandomPlayerIssue} over texts that are already parsed. */
export function findParsedSecondRandomPlayerIssue(
  parsedTexts: readonly TemplateTagParseResult[],
): LocatedTemplateTagIssue | undefined {
  if (parsedTexts.some(({ tags }) => tags.some((tag) => tag.name === FIRST))) return undefined;
  for (const [textIndex, { tags }] of parsedTexts.entries()) {
    const tag = tags.find((candidate) => candidate.name === SECOND);
    if (!tag) continue;
    return {
      textIndex,
      issue: {
        code: 'tag.second-random-player-without-first',
        textPosition: tag.textPosition,
        tagName: FIRST,
        expected: FIRST,
        actual: SECOND,
        message: `${formatTag(tag)} at character ${tag.textPosition}: {${SECOND}} needs {${FIRST}} in a text of the same localization; add {${FIRST}} or use it instead of {${SECOND}}.`,
      },
    };
  }
  return undefined;
}

/**
 * The only cross-text tag rule: `{losowy_gracz_2}` needs `{losowy_gracz}` in some text of the
 * same localization (body, alternativeBody, endText). Reported at the first `{losowy_gracz_2}`.
 */
export function findSecondRandomPlayerIssue(
  texts: readonly string[],
): LocatedTemplateTagIssue | undefined {
  return findParsedSecondRandomPlayerIssue(texts.map((text) => parseTemplateTags(text)));
}
