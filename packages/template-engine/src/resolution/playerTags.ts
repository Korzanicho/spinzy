import { tagCatalog } from '@spinzy/content-model/template-tags';

import type { PlayerTagName } from './templateResolutionTypes.ts';

/** Catalog tags that name one player; every such tag in a task names a different player. */
export const playerTagNames: ReadonlySet<string> = new Set(
  tagCatalog.filter((definition) => definition.designatesPlayer).map(({ name }) => name),
);

/** Random player tags in draw order. */
export const randomPlayerTags = [
  'losowy_gracz',
  'losowy_gracz_2',
] as const satisfies readonly PlayerTagName[];
