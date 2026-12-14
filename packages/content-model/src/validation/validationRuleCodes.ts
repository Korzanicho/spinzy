export type ValidationSeverity = 'error' | 'warning';

export interface ValidationRuleDefinition {
  readonly code: string;
  readonly severity: ValidationSeverity;
  readonly releaseOnly: boolean;
}

const error = (code: string, releaseOnly = false) =>
  ({ code, severity: 'error', releaseOnly }) as const;
const warning = (code: string) => ({ code, severity: 'warning', releaseOnly: false }) as const;

/** Every rule the validator can report; see contracts/validation-rules.md. */
export const validationRuleCodes = [
  error('document.unreadable'),
  error('document.not-a-content-set'),
  error('schema.unsupported-major-version'),
  error('schema.unsupported-minor-version'),
  error('structure.unknown-field'),
  error('structure.missing-field'),
  error('structure.invalid-type'),
  error('structure.invalid-value'),
  error('identifier.duplicate'),
  error('language.duplicate'),
  error('reference.missing-pack'),
  error('reference.missing-category'),
  error('reference.undeclared-language'),
  error('task.source-localization-missing'),
  error('provenance.inconsistent-source-language'),
  warning('availability.missing-parent-localization'),
  error('text.blank'),
  error('text.too-long'),
  error('public-layer.forbidden-word'),
  warning('public-layer.word-list-missing'),
  error('tag.syntax'),
  error('tag.unknown'),
  error('tag.not-allowed-for-audience'),
  error('tag.not-allowed-in-field'),
  error('tag.sponsor-outside-sponsored-task'),
  error('tag.localization-mismatch'),
  error('tag.second-random-player-without-first'),
  error('timer.multiple'),
  error('timer.out-of-range'),
  error('timer.in-ongoing-task'),
  error('ongoing.spin-range-order'),
  error('ongoing.end-text-missing'),
  error('ongoing.end-text-unexpected'),
  error('alternative.without-drinking-flag'),
  error('alternative.tag-mismatch'),
  error('task.minimum-players-below-derived'),
  error('pack.availability-window-order'),
  warning('pack.without-categories'),
  warning('category.without-tasks'),
  warning('category.no-published-tasks'),
  error('release.published-references-unpublished', true),
] as const satisfies readonly ValidationRuleDefinition[];

export type ValidationRuleCode = (typeof validationRuleCodes)[number]['code'];

const severityByCode = new Map<string, ValidationSeverity>(
  validationRuleCodes.map((rule) => [rule.code, rule.severity]),
);

export function severityOf(code: ValidationRuleCode): ValidationSeverity {
  return severityByCode.get(code) ?? 'error';
}
