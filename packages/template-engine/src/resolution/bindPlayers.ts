import { anchorFieldFor } from './checkGameContext.ts';
import { randomPlayerTags } from './playerTags.ts';
import type {
  PersonBinding,
  Player,
  PlayerTagName,
  RandomSource,
  ResolutionRequest,
} from './templateResolutionTypes.ts';

type MutableBinding = Partial<Record<PlayerTagName, string>>;

/**
 * Binds `{gracz}` and `{nastepny_gracz}` without randomness: kept from the input binding, else
 * the anchor player (drawn / current turn) and the next player in game order. Assumes a checked
 * context.
 */
export function bindAnchoredPlayers(
  tagNames: ReadonlySet<string>,
  request: ResolutionRequest,
): MutableBinding {
  const { players } = request.game;
  const anchorId = request.game[anchorFieldFor(request)] as string;
  const binding: MutableBinding = { ...request.personBinding };
  if (tagNames.has('gracz') && binding.gracz === undefined) binding.gracz = anchorId;
  if (tagNames.has('nastepny_gracz') && binding.nastepny_gracz === undefined) {
    const base = binding.gracz ?? anchorId;
    const index = players.findIndex(({ id }) => id === base);
    binding.nastepny_gracz = (players[(index + 1) % players.length] as Player).id;
  }
  return binding;
}

function draw(randomSource: RandomSource, candidates: readonly Player[]): Player {
  const value = randomSource();
  if (!(value >= 0 && value < 1)) {
    throw new RangeError(`randomSource must return a number in [0, 1), got ${value}.`);
  }
  return candidates[Math.floor(value * candidates.length)] as Player;
}

/**
 * Draws every unbound random player tag of the text, in the order `{losowy_gracz}`,
 * `{losowy_gracz_2}`, uniformly from players not bound to another tag.
 */
export function bindRandomPlayers(
  tagNames: ReadonlySet<string>,
  binding: MutableBinding,
  request: ResolutionRequest,
): PersonBinding {
  for (const tagName of randomPlayerTags) {
    if (!tagNames.has(tagName) || binding[tagName] !== undefined) continue;
    const boundIds = new Set(Object.values(binding));
    const candidates = request.game.players.filter(({ id }) => !boundIds.has(id));
    binding[tagName] = draw(request.randomSource, candidates).id;
  }
  return binding;
}
