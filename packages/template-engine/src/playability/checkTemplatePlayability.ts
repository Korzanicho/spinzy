import { countDistinctPlayerTags, GAME_MINIMUM_PLAYERS } from '@spinzy/content-model/template-tags';

import type { Playability } from '../resolution/templateResolutionTypes.ts';

/**
 * Whether a task can be played with `playerCount` players, without drawing. `localizations` holds,
 * per localization, all template texts of the task (body, alternativeBody, endText); the minimum
 * equals `deriveMinimumPlayers` of the content validator.
 */
export function checkTemplatePlayability(input: {
  readonly localizations: readonly (readonly string[])[];
  readonly playerCount: number;
}): Playability {
  const minimumPlayers = Math.max(
    GAME_MINIMUM_PLAYERS,
    ...input.localizations.map((texts) => countDistinctPlayerTags(texts)),
  );
  if (input.playerCount >= minimumPlayers) return { kind: 'playable', minimumPlayers };
  return {
    kind: 'not-playable',
    minimumPlayers,
    issues: [
      {
        code: 'game.not-enough-players',
        expected: minimumPlayers,
        actual: input.playerCount,
        message: `This task needs at least ${minimumPlayers} players and the game has ${input.playerCount}; skip the task or add players.`,
      },
    ],
  };
}
