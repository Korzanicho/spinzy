import { getLocales } from 'expo-localization';

export function setDeviceLanguages(...languageCodes: string[]) {
  jest.mocked(getLocales).mockReturnValue(
    languageCodes.map((languageCode) => ({
      languageCode,
      languageTag: languageCode,
    })) as ReturnType<typeof getLocales>,
  );
}
