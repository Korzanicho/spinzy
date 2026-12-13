import path from 'node:path';
import { renderRouter } from 'expo-router/testing-library';
import englishDictionary from '../../src/i18n/locales/en.json';
import polishDictionary from '../../src/i18n/locales/pl.json';

const APP_ROUTES_DIRECTORY = path.resolve(__dirname, '../../app');

export const englishMessages = englishDictionary.messages;
export const polishMessages = polishDictionary.messages;

export function renderSpinzyApp(initialUrl = '/') {
  return renderRouter(APP_ROUTES_DIRECTORY, { initialUrl });
}
