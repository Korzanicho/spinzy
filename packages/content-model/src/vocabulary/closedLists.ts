export const accessPlans = ['free', 'premium', 'paid', 'sponsored'] as const;
export type AccessPlan = (typeof accessPlans)[number];

export const categoryIcons = ['sparkles', 'smile', 'flame', 'heart', 'camera', 'party'] as const;
export type CategoryIcon = (typeof categoryIcons)[number];

export const categoryAccents = ['pink', 'blue', 'lime'] as const;
export type CategoryAccent = (typeof categoryAccents)[number];

export const taskAudiences = ['single', 'everyone'] as const;
export type TaskAudience = (typeof taskAudiences)[number];

export const taskIntensities = ['mild', 'standard', 'daring'] as const;
export type TaskIntensity = (typeof taskIntensities)[number];

export const workflowStatuses = ['draft', 'in-review', 'published', 'retired'] as const;
export type WorkflowStatus = (typeof workflowStatuses)[number];

export const originKinds = ['human', 'ai', 'import'] as const;
export type OriginKind = (typeof originKinds)[number];

export const provenanceKinds = ['original', 'human-translation', 'machine-translation'] as const;
export type ProvenanceKind = (typeof provenanceKinds)[number];

export const verificationStatuses = ['unverified', 'auto-verified', 'human-verified'] as const;
export type VerificationStatus = (typeof verificationStatuses)[number];

export const ongoingEndConditionKinds = ['spin-count', 'duration'] as const;
export type OngoingEndConditionKind = (typeof ongoingEndConditionKinds)[number];

export const taskLocalizationTemplateFields = ['body', 'alternativeBody', 'endText'] as const;
export type TaskLocalizationTemplateField = (typeof taskLocalizationTemplateFields)[number];

export const tagPlacements = ['base-form', 'agreement-neutral-number', 'standalone'] as const;
export type TagPlacement = (typeof tagPlacements)[number];

export const ELEMENT_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const LANGUAGE_CODE_PATTERN = /^[a-z]{2,3}$/;
export const EXTENSION_KEY_PATTERN = /^[a-z][a-z0-9]*(?:\.[a-z0-9-]+)+$/;
