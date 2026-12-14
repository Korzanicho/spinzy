import type { Category, Pack, Task } from '../contentSet/contentSetTypes.ts';
import { deriveMinimumPlayers } from '../templateTags/deriveMinimumPlayers.ts';
import { parseTemplateTags } from '../templateTags/parseTemplateTags.ts';
import type { TaskAudience, TaskIntensity } from '../vocabulary/closedLists.ts';

const TIMER_TAG_NAME = 'timer';

export interface TaskDescription {
  readonly taskId: string;
  readonly audience: TaskAudience;
  readonly intensity: TaskIntensity;
  readonly referencesDrinking: boolean;
  readonly isTimed: boolean;
  readonly timerSeconds?: number;
  readonly isOngoing: boolean;
  readonly isSponsored: boolean;
  readonly isEffectivelyAdultOnly: boolean;
  readonly minimumPlayers: number;
  readonly availableLanguages: readonly string[];
}

function findTimerSeconds(task: Task): number | undefined {
  for (const localization of Object.values(task.localizations)) {
    const timerTag = parseTemplateTags(localization.body).tags.find(
      (tag) => tag.name === TIMER_TAG_NAME && tag.parameter !== undefined,
    );
    if (timerTag) return timerTag.parameter;
  }
  return undefined;
}

type Localized = { readonly localizations: Readonly<Record<string, unknown>> };

/** Languages a task can be played in: its own localizations that its category and pack also have (FR-023). */
export function findAvailableLanguages(
  task: Localized,
  category: Localized,
  pack: Localized,
): string[] {
  return Object.keys(task.localizations).filter(
    (language) => language in category.localizations && language in pack.localizations,
  );
}

/** Derived, never-stored facts about a task; `category` is the task's category and `pack` that category's pack. */
export function describeTask(task: Task, category: Category, pack: Pack): TaskDescription {
  const timerSeconds = findTimerSeconds(task);
  const availableLanguages = findAvailableLanguages(task, category, pack);
  return {
    taskId: task.id,
    audience: task.audience,
    intensity: task.intensity,
    referencesDrinking: task.referencesDrinking,
    isTimed: timerSeconds !== undefined,
    ...(timerSeconds === undefined ? {} : { timerSeconds }),
    isOngoing: task.ongoing !== undefined,
    isSponsored: task.sponsorship !== undefined,
    isEffectivelyAdultOnly: task.isAdultOnly || category.isAdultOnly,
    minimumPlayers: Math.max(deriveMinimumPlayers(task), task.minimumPlayers ?? 0),
    availableLanguages,
  };
}
