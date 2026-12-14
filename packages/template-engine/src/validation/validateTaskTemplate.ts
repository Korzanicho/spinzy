import {
  findSecondRandomPlayerIssue,
  findTemplateTagIssues,
  type TemplateContext,
  type TemplateTagIssue,
} from '@spinzy/content-model/template-tags';

/**
 * Every template issue of one text without game data, judged exactly like the content validator.
 * `localizationTexts` (body, alternativeBody, endText of the same localization) decides
 * `tag.second-random-player-without-first`, which is reported only on the first text holding
 * `{losowy_gracz_2}`.
 */
export function validateTaskTemplate(
  text: string,
  context: TemplateContext,
  localizationTexts: readonly string[] = [text],
): TemplateTagIssue[] {
  const issues = findTemplateTagIssues(text, context);
  const located = findSecondRandomPlayerIssue(localizationTexts);
  if (located && localizationTexts[located.textIndex] === text) issues.push(located.issue);
  return issues;
}
