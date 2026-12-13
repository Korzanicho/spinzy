import { FALLBACK_LANGUAGE_CODE, supportedLanguageCodes } from './supportedLanguages';

type DeviceLocale = { languageCode: string | null; languageTag?: string };

export function resolveDeviceLanguage(
  deviceLocales: readonly DeviceLocale[],
  availableLanguageCodes: readonly string[] = supportedLanguageCodes,
): string {
  for (const { languageTag, languageCode } of deviceLocales) {
    const supportedCode = [languageTag, languageCode].find(
      (candidateCode) =>
        candidateCode !== undefined &&
        candidateCode !== null &&
        availableLanguageCodes.includes(candidateCode),
    );
    if (supportedCode) return supportedCode;
  }
  return FALLBACK_LANGUAGE_CODE;
}
