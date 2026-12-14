import { findTagDefinition } from '../vocabulary/tagCatalog.ts';
import { parseTemplateTags } from './parseTemplateTags.ts';

/** Number of distinct player-designating tags across the texts; each one names a different player. */
export function countDistinctPlayerTags(texts: readonly string[]): number {
  const playerTags = new Set<string>();
  for (const text of texts) {
    for (const { name } of parseTemplateTags(text).tags) {
      if (findTagDefinition(name)?.designatesPlayer) playerTags.add(name);
    }
  }
  return playerTags.size;
}
