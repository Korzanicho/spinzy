export const GAME_MINIMUM_PLAYERS = 2;

export const contentLimits = {
  elementId: { minLength: 3, maxLength: 64 },
  languageNativeName: { maxLength: 32 },
  originSource: { maxLength: 200 },
  machineTranslationProvider: { maxLength: 100 },
  packName: { maxLength: 32 },
  packDescription: { maxLength: 160 },
  categoryName: { maxLength: 24 },
  categoryDescription: { maxLength: 60 },
  sponsorName: { maxLength: 40 },
  taskTitle: { maxLength: 40 },
  taskBody: { maxLength: 280 },
  taskAlternativeBody: { maxLength: 280 },
  taskEndText: { maxLength: 160 },
  ongoingSpins: { minimum: 1, maximum: 50 },
  ongoingMinutes: { minimum: 1, maximum: 120 },
  timerSeconds: { minimum: 5, maximum: 300 },
  taskMinimumPlayers: { minimum: GAME_MINIMUM_PLAYERS },
} as const;

export type ContentLimits = typeof contentLimits;
