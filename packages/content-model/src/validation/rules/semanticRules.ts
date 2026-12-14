import type { SemanticRule } from '../validationContext.ts';
import type { ValidationMode } from '../validationReport.ts';
import { alternativeRules } from './alternativeRules.ts';
import { availabilityRules } from './availabilityRules.ts';
import { catalogRules } from './catalogRules.ts';
import { identifierAndReferenceRules } from './identifierAndReferenceRules.ts';
import { localizationRules } from './localizationRules.ts';
import { publicLayerRules } from './publicLayerRules.ts';
import { releaseRules } from './releaseRules.ts';
import { tagRules } from './tagRules.ts';
import { textRules } from './textRules.ts';
import { timerAndOngoingRules } from './timerAndOngoingRules.ts';

const authoringRules: readonly SemanticRule[] = [
  ...identifierAndReferenceRules,
  ...localizationRules,
  ...availabilityRules,
  ...textRules,
  ...publicLayerRules,
  ...tagRules,
  ...timerAndOngoingRules,
  ...alternativeRules,
  ...catalogRules,
];

export function semanticRules(mode: ValidationMode): readonly SemanticRule[] {
  return mode === 'release' ? [...authoringRules, ...releaseRules] : authoringRules;
}
