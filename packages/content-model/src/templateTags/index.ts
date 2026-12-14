// Zod-free entry (`@spinzy/content-model/template-tags`) for runtimes such as the template engine.
export {
  findTagDefinition,
  tagCatalog,
  type LocalizedGuideText,
  type TemplateTagDefinition,
  type TemplateTagParameter,
} from '../vocabulary/tagCatalog.ts';
export {
  parseTemplateTags,
  type ParsedTemplateTag,
  type TemplateTagParseResult,
  type TemplateTagSourceRange,
  type TemplateTagSyntaxProblem,
} from './parseTemplateTags.ts';
export {
  findParsedTemplateTagIssues,
  findTemplateTagIssues,
  type TemplateContext,
  type TemplateIssueCode,
  type TemplateTagIssue,
} from './findTemplateTagIssues.ts';
export {
  findParsedSecondRandomPlayerIssue,
  findSecondRandomPlayerIssue,
  type LocatedTemplateTagIssue,
} from './findSecondRandomPlayerIssue.ts';
export { countDistinctPlayerTags } from './countDistinctPlayerTags.ts';
export { GAME_MINIMUM_PLAYERS, contentLimits } from '../vocabulary/contentLimits.ts';
export {
  LANGUAGE_CODE_PATTERN,
  taskAudiences,
  taskLocalizationTemplateFields,
  type TaskAudience,
  type TaskLocalizationTemplateField,
} from '../vocabulary/closedLists.ts';
