import { GAME_MINIMUM_PLAYERS, type ParsedTemplateTag } from '@spinzy/content-model/template-tags';

import { playerTagNames } from './playerTags.ts';
import type {
  EngineIssue,
  GameContext,
  PersonBinding,
  ResolutionRequest,
} from './templateResolutionTypes.ts';

type AnchorField = 'drawnPlayerId' | 'currentTurnPlayerId';

/** The context field naming the player `{gracz}` / `{nastepny_gracz}` are anchored on. */
export function anchorFieldFor(request: ResolutionRequest): AnchorField {
  return request.template.context.audience === 'single' ? 'drawnPlayerId' : 'currentTurnPlayerId';
}

function needsAnchor(tagNames: ReadonlySet<string>, binding: PersonBinding): boolean {
  if (binding.gracz !== undefined) return false;
  return (
    tagNames.has('gracz') ||
    (tagNames.has('nastepny_gracz') && binding.nastepny_gracz === undefined)
  );
}

function invalidContext(field: string, problem: string): EngineIssue {
  return {
    code: 'game.invalid-context',
    actual: field,
    message: `Invalid game context: ${problem}`,
  };
}

function checkPlayers(game: GameContext, issues: EngineIssue[]): void {
  if (game.players.length === 0) {
    issues.push(invalidContext('players', 'players must list at least one player.'));
  } else if (new Set(game.players.map(({ id }) => id)).size !== game.players.length) {
    issues.push(invalidContext('players', 'every player id must be unique.'));
  }
}

function checkBinding(
  binding: PersonBinding,
  playerIds: ReadonlySet<string>,
  issues: EngineIssue[],
): void {
  const boundIds = Object.values(binding);
  if (new Set(boundIds).size !== boundIds.length) {
    issues.push(
      invalidContext('personBinding', 'personBinding must name a different player for every tag.'),
    );
  }
  for (const [tagName, playerId] of Object.entries(binding)) {
    if (playerIds.has(playerId)) continue;
    issues.push({
      code: 'binding.player-not-in-game',
      tagName,
      actual: playerId,
      message: `Player "${playerId}" bound to {${tagName}} is no longer in the game; resolve the task again without that binding or bring the player back.`,
    });
  }
}

function checkPlayerCount(
  tagNames: ReadonlySet<string>,
  binding: PersonBinding,
  playerCount: number,
  issues: EngineIssue[],
): void {
  const persons = new Set([
    ...Object.keys(binding),
    ...[...tagNames].filter((name) => playerTagNames.has(name)),
  ]);
  const minimumPlayers = Math.max(GAME_MINIMUM_PLAYERS, persons.size);
  if (playerCount >= minimumPlayers) return;
  issues.push({
    code: 'game.not-enough-players',
    expected: minimumPlayers,
    actual: playerCount,
    message: `This task needs at least ${minimumPlayers} players and the game has ${playerCount}; skip the task or add players.`,
  });
}

/** Every problem of the game data for an already valid template, all at once (FR-015). */
export function checkGameContext(
  tags: readonly ParsedTemplateTag[],
  request: ResolutionRequest,
): EngineIssue[] {
  const { template, game, languageData } = request;
  const binding = request.personBinding ?? {};
  const firstTags = new Map<string, ParsedTemplateTag>();
  for (const tag of tags) if (!firstTags.has(tag.name)) firstTags.set(tag.name, tag);
  const tagNames: ReadonlySet<string> = new Set(firstTags.keys());
  const issues: EngineIssue[] = [];

  checkPlayers(game, issues);
  if (game.players.length > 0) {
    const playerIds = new Set(game.players.map(({ id }) => id));
    const anchorField = anchorFieldFor(request);
    const anchorId = game[anchorField];
    if (needsAnchor(tagNames, binding) && (anchorId === undefined || !playerIds.has(anchorId))) {
      issues.push(
        invalidContext(anchorField, `${anchorField} must name a player of the game for this task.`),
      );
    }
    checkBinding(binding, playerIds, issues);
    checkPlayerCount(tagNames, binding, game.players.length, issues);
  }
  if (!Number.isInteger(game.roundNumber) || game.roundNumber < 1) {
    issues.push(invalidContext('roundNumber', 'roundNumber must be a whole number of at least 1.'));
  }

  const sponsorTag = firstTags.get('sponsor');
  if (sponsorTag && (template.sponsorName ?? '').trim() === '') {
    issues.push({
      code: 'tag.value-missing',
      textPosition: sponsorTag.textPosition,
      tagName: 'sponsor',
      message: `{sponsor} at character ${sponsorTag.textPosition} has no sponsor name; pass sponsorName for this sponsored task.`,
    });
  }

  for (const name of ['wszyscy', 'timer']) {
    const tag = firstTags.get(name);
    if (!tag || languageData?.languageCode === template.languageCode) continue;
    issues.push({
      code: 'language.tag-data-missing',
      textPosition: tag.textPosition,
      tagName: name,
      expected: template.languageCode,
      ...(languageData && { actual: languageData.languageCode }),
      message: `{${name}} at character ${tag.textPosition} needs tag language data for "${template.languageCode}"; add the language to tag-language-data.json or pass its data.`,
    });
  }
  return issues;
}
