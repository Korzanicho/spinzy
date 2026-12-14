import type { Task } from '../contentSet/contentSetTypes.ts';
import { taskLocalizationTemplateFields } from '../vocabulary/closedLists.ts';
import { GAME_MINIMUM_PLAYERS } from '../vocabulary/contentLimits.ts';
import { findTagDefinition } from '../vocabulary/tagCatalog.ts';
import { parseTemplateTags } from './parseTemplateTags.ts';

/** Players required by the tags in every template text of every localization (ignores the explicit `minimumPlayers`). */
export function deriveMinimumPlayers(task: Task): number {
  let minimumPlayers = GAME_MINIMUM_PLAYERS;
  for (const localization of Object.values(task.localizations)) {
    for (const field of taskLocalizationTemplateFields) {
      const text = localization[field];
      if (text === undefined) continue;
      for (const tag of parseTemplateTags(text).tags) {
        const requiredPlayers = findTagDefinition(tag.name)?.requiredPlayers ?? 0;
        minimumPlayers = Math.max(minimumPlayers, requiredPlayers);
      }
    }
  }
  return minimumPlayers;
}
