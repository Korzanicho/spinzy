import { z } from 'zod';

import {
  ELEMENT_ID_PATTERN,
  EXTENSION_KEY_PATTERN,
  LANGUAGE_CODE_PATTERN,
  accessPlans,
  categoryAccents,
  categoryIcons,
  originKinds,
  taskAudiences,
  taskIntensities,
  verificationStatuses,
  workflowStatuses,
} from '../vocabulary/closedLists.ts';
import { contentLimits } from '../vocabulary/contentLimits.ts';

const positiveInteger = z.int().min(1);

const elementIdSchema = z
  .string()
  .min(contentLimits.elementId.minLength)
  .max(contentLimits.elementId.maxLength)
  .regex(ELEMENT_ID_PATTERN);

export const languageCodeSchema = z.string().regex(LANGUAGE_CODE_PATTERN);

export const extensionsSchema = z.record(z.string().regex(EXTENSION_KEY_PATTERN), z.unknown());

export const originSchema = z.strictObject({
  kind: z.enum(originKinds),
  source: z.string().optional(),
});

const verificationSchema = z.enum(verificationStatuses);

export const provenanceSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('original'),
    sourceLanguage: languageCodeSchema.optional(),
    verification: verificationSchema,
  }),
  z.strictObject({
    kind: z.literal('human-translation'),
    sourceLanguage: languageCodeSchema,
    verification: verificationSchema,
  }),
  z.strictObject({
    kind: z.literal('machine-translation'),
    sourceLanguage: languageCodeSchema,
    machineTranslationProvider: z.string(),
    verification: verificationSchema,
  }),
]);

export const languageSchema = z.strictObject({
  code: languageCodeSchema,
  nativeName: z.string(),
});

const commonElementFields = {
  id: elementIdSchema,
  revision: positiveInteger,
  origin: originSchema,
  status: z.enum(workflowStatuses),
  extensions: extensionsSchema.optional(),
};

function localizationsSchema<Localization extends z.ZodType>(localization: Localization) {
  return z
    .record(languageCodeSchema, localization)
    .refine((localizations) => Object.keys(localizations).length > 0, {
      message: 'At least one localization is required',
    })
    .meta({ minProperties: 1 });
}

const dateTimeWithOffset = z.iso.datetime({ offset: true });

export const packLocalizationSchema = z.strictObject({
  name: z.string(),
  description: z.string(),
  provenance: provenanceSchema,
});

export const packSchema = z.strictObject({
  ...commonElementFields,
  accessPlan: z.enum(accessPlans),
  availabilityWindow: z
    .strictObject({ startsAt: dateTimeWithOffset, endsAt: dateTimeWithOffset })
    .optional(),
  localizations: localizationsSchema(packLocalizationSchema),
});

export const categoryLocalizationSchema = z.strictObject({
  name: z.string(),
  description: z.string(),
  provenance: provenanceSchema,
});

export const categorySchema = z.strictObject({
  ...commonElementFields,
  packId: elementIdSchema,
  icon: z.enum(categoryIcons),
  accent: z.enum(categoryAccents),
  displayOrder: z.int().min(0),
  isAdultOnly: z.boolean(),
  localizations: localizationsSchema(categoryLocalizationSchema),
});

const { ongoingSpins, ongoingMinutes, taskMinimumPlayers } = contentLimits;
const spinCountSchema = z.int().min(ongoingSpins.minimum).max(ongoingSpins.maximum);

export const ongoingTraitSchema = z.strictObject({
  endCondition: z.discriminatedUnion('kind', [
    z.strictObject({
      kind: z.literal('spin-count'),
      minSpins: spinCountSchema,
      maxSpins: spinCountSchema,
    }),
    z.strictObject({
      kind: z.literal('duration'),
      minutes: z.int().min(ongoingMinutes.minimum).max(ongoingMinutes.maximum),
    }),
  ]),
});

export const taskLocalizationSchema = z.strictObject({
  title: z.string(),
  body: z.string(),
  alternativeBody: z.string().optional(),
  endText: z.string().optional(),
  provenance: provenanceSchema,
});

export const taskSchema = z.strictObject({
  ...commonElementFields,
  categoryId: elementIdSchema,
  audience: z.enum(taskAudiences),
  intensity: z.enum(taskIntensities),
  isAdultOnly: z.boolean(),
  referencesDrinking: z.boolean(),
  minimumPlayers: z.int().min(taskMinimumPlayers.minimum).optional(),
  sourceLanguage: languageCodeSchema,
  ongoing: ongoingTraitSchema.optional(),
  sponsorship: z.strictObject({ sponsorName: z.string() }).optional(),
  localizations: localizationsSchema(taskLocalizationSchema),
});

const rootFields = {
  $schema: z.string().optional(),
  schemaVersion: z.string(),
  extensions: extensionsSchema.optional(),
};

export const contentSetSchema = z.strictObject({
  ...rootFields,
  languages: z.array(languageSchema).min(1),
  packs: z.array(packSchema),
  categories: z.array(categorySchema),
  tasks: z.array(taskSchema),
});

/** Root shape with unchecked elements, so each element can be validated on its own. */
export const contentSetEnvelopeSchema = z.strictObject({
  ...rootFields,
  languages: z.array(z.unknown()).min(1),
  packs: z.array(z.unknown()),
  categories: z.array(z.unknown()),
  tasks: z.array(z.unknown()),
});
