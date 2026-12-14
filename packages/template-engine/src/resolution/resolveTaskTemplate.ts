import {
  findParsedSecondRandomPlayerIssue,
  findParsedTemplateTagIssues,
  parseTemplateTags,
} from '@spinzy/content-model/template-tags';

import { bindAnchoredPlayers, bindRandomPlayers } from './bindPlayers.ts';
import { checkGameContext } from './checkGameContext.ts';
import { renderTemplateText } from './renderTemplateText.ts';
import type {
  EngineIssue,
  ResolutionRequest,
  TagLanguageData,
  TemplateResolution,
} from './templateResolutionTypes.ts';

function unresolvable(issues: readonly EngineIssue[]): TemplateResolution {
  return { kind: 'unresolvable', issues };
}

/**
 * Turns a task template into card text for the current game. Never returns partial text: any
 * template or game-context problem gives `unresolvable` with all issues of that stage, and then
 * `randomSource` is not called.
 */
export function resolveTaskTemplate(request: ResolutionRequest): TemplateResolution {
  const { template } = request;
  const parsed = parseTemplateTags(template.text);
  const templateIssues: EngineIssue[] = findParsedTemplateTagIssues(parsed, template.context);
  if (request.personBinding?.losowy_gracz === undefined) {
    const located = findParsedSecondRandomPlayerIssue([parsed]);
    if (located) templateIssues.push(located.issue);
  }
  if (templateIssues.length > 0) return unresolvable(templateIssues);

  const contextIssues = checkGameContext(parsed.tags, request);
  if (contextIssues.length > 0) return unresolvable(contextIssues);

  const tagNames: ReadonlySet<string> = new Set(parsed.tags.map(({ name }) => name));
  const anchored = bindAnchoredPlayers(tagNames, request);
  const anchoredIds = Object.values(anchored);
  if (new Set(anchoredIds).size !== anchoredIds.length) {
    return unresolvable([
      {
        code: 'game.invalid-context',
        actual: 'personBinding',
        message:
          'Invalid game context: the drawn or next player is already bound to another tag in personBinding; resolve the task with a binding from the same task and turn.',
      },
    ]);
  }
  const personBinding = bindRandomPlayers(tagNames, anchored, request);

  const text = renderTemplateText(parsed, {
    request,
    binding: personBinding,
    languageData: request.languageData as TagLanguageData,
    playerNames: new Map(request.game.players.map(({ id, name }) => [id, name])),
  });
  const timer = parsed.tags.find(({ name }) => name === 'timer');
  return {
    kind: 'resolved',
    text,
    personBinding,
    ...(timer && { timerSeconds: timer.parameter as number }),
  };
}
