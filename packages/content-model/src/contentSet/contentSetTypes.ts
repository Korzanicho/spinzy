import type { z } from 'zod';

import type {
  categoryLocalizationSchema,
  categorySchema,
  contentSetSchema,
  languageSchema,
  ongoingTraitSchema,
  originSchema,
  packLocalizationSchema,
  packSchema,
  provenanceSchema,
  taskLocalizationSchema,
  taskSchema,
} from './contentSetSchema.ts';

export type ContentSet = z.infer<typeof contentSetSchema>;
export type Language = z.infer<typeof languageSchema>;
export type Pack = z.infer<typeof packSchema>;
export type PackLocalization = z.infer<typeof packLocalizationSchema>;
export type Category = z.infer<typeof categorySchema>;
export type CategoryLocalization = z.infer<typeof categoryLocalizationSchema>;
export type Task = z.infer<typeof taskSchema>;
export type TaskLocalization = z.infer<typeof taskLocalizationSchema>;
export type OngoingTrait = z.infer<typeof ongoingTraitSchema>;
export type Provenance = z.infer<typeof provenanceSchema>;
export type Origin = z.infer<typeof originSchema>;
