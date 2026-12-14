import type { Task } from '../contentSet/contentSetTypes.ts';
import { taskLocalizationTemplateFields } from '../vocabulary/closedLists.ts';
import { GAME_MINIMUM_PLAYERS } from '../vocabulary/contentLimits.ts';
import { countDistinctPlayerTags } from './countDistinctPlayerTags.ts';

/**
 * Players required by the person tags of the task (ignores the explicit `minimumPlayers`): the
 * distinct person tags across body, alternativeBody and endText of one localization, maximum over
 * localizations, never below the game minimum.
 */
export function deriveMinimumPlayers(task: Task): number {
  let minimumPlayers = GAME_MINIMUM_PLAYERS;
  for (const localization of Object.values(task.localizations)) {
    const texts = taskLocalizationTemplateFields.flatMap((field) => localization[field] ?? []);
    minimumPlayers = Math.max(minimumPlayers, countDistinctPlayerTags(texts));
  }
  return minimumPlayers;
}
