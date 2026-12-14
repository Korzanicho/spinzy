import type { ElementEntry, SemanticRule, ValidationContext } from '../validationContext.ts';

const PUBLISHED = 'published';

function checkPublishedParents(
  context: ValidationContext,
  children: readonly ElementEntry<unknown>[],
  parentType: 'pack' | 'category',
): void {
  for (const child of children) {
    if (child.status !== PUBLISHED || child.parentId === undefined) continue;
    const [parent] = context.entriesWithId(parentType, child.parentId);
    if (!parent || parent.status === PUBLISHED) continue;
    context.report(
      'release.published-references-unpublished',
      child,
      [parentType === 'pack' ? 'packId' : 'categoryId'],
      `is published but its ${parentType} "${child.parentId}" is "${parent.status ?? 'unknown'}"; publish the ${parentType} or unpublish this ${child.elementType} before release.`,
      { expected: PUBLISHED, ...(parent.status === undefined ? {} : { actual: parent.status }) },
    );
  }
}

const publishedReferencesUnpublished: SemanticRule = (context) => {
  checkPublishedParents(context, context.categories, 'pack');
  checkPublishedParents(context, context.tasks, 'category');
};

export const releaseRules: readonly SemanticRule[] = [publishedReferencesUnpublished];
