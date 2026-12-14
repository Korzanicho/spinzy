import registerRequireContextHook from 'babel-plugin-require-context-hook/register';
import { getLocales } from 'expo-localization';
import { inMemoryStorage } from './__tests__/support/inMemoryStorage';

registerRequireContextHook();

jest.mock('react-native-mmkv', () => ({
  createMMKV: () => jest.requireActual('./__tests__/support/inMemoryStorage').inMemoryStorage,
}));

jest.mock('expo-localization', () => {
  const getLocales = jest.fn(() => [{ languageCode: 'en', languageTag: 'en-US' }]);
  return { getLocales, useLocales: () => getLocales() };
});

beforeEach(() => {
  inMemoryStorage.clearAll();
  jest.mocked(getLocales).mockReturnValue([{ languageCode: 'en', languageTag: 'en-US' }] as never);
});
