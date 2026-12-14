import { deriveMinimumPlayers } from '../../templateTags/deriveMinimumPlayers.ts';
import {
  parsedEntries,
  type ElementEntry,
  type SemanticRule,
  type ValidationContext,
} from '../validationContext.ts';

const RETIRED = 'retired';
const PUBLISHED = 'published';

const minimumPlayers: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.tasks)) {
    const explicit = entry.parsed.minimumPlayers;
    if (explicit === undefined) continue;
    const derived = deriveMinimumPlayers(entry.parsed);
    if (explicit >= derived) continue;
    context.report(
      'task.minimum-players-below-derived',
      entry,
      ['minimumPlayers'],
      `${explicit} is below the ${derived} players its tags need; raise it to at least ${derived} or remove it.`,
      { expected: derived, actual: explicit },
    );
  }
};

const availabilityWindowOrder: SemanticRule = (context) => {
  for (const entry of parsedEntries(context.packs)) {
    const window = entry.parsed.availabilityWindow;
    if (!window || Date.parse(window.startsAt) < Date.parse(window.endsAt)) continue;
    context.report(
      'pack.availability-window-order',
      entry,
      ['availabilityWindow'],
      `"startsAt" (${window.startsAt}) is not before "endsAt" (${window.endsAt}); fix the dates.`,
      { expected: `startsAt < ${window.endsAt}`, actual: window.startsAt },
    );
  }
};

function activeChildren(
  children: readonly ElementEntry<unknown>[],
  parentId: string,
): ElementEntry<unknown>[] {
  return children.filter((child) => child.parentId === parentId && child.status !== RETIRED);
}

function activeParsed<Parsed extends { id: string; status: string }>(
  entries: readonly ElementEntry<Parsed>[],
) {
  return parsedEntries(entries).filter((entry) => entry.parsed.status !== RETIRED);
}

function emptyParents(context: ValidationContext): void {
  for (const entry of activeParsed(context.packs)) {
    if (activeChildren(context.categories, entry.parsed.id).length > 0) continue;
    context.report(
      'pack.without-categories',
      entry,
      [],
      'has no non-retired categories; it will not appear in the game. Add a category or retire the pack.',
    );
  }
  for (const entry of activeParsed(context.categories)) {
    const tasks = activeChildren(context.tasks, entry.parsed.id);
    if (tasks.length === 0) {
      context.report(
        'category.without-tasks',
        entry,
        [],
        'has no non-retired tasks; it will not appear in the game. Add a task or retire the category.',
      );
    } else if (
      entry.parsed.status === PUBLISHED &&
      !tasks.some((task) => task.status === PUBLISHED)
    ) {
      context.report(
        'category.no-published-tasks',
        entry,
        [],
        'is published but none of its tasks is; publish a task or unpublish the category.',
      );
    }
  }
}

export const catalogRules: readonly SemanticRule[] = [
  minimumPlayers,
  availabilityWindowOrder,
  emptyParents,
];
