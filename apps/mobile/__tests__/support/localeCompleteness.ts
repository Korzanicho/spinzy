import Ajv2020 from 'ajv/dist/2020';
import localeDictionarySchema from '../../src/i18n/localeDictionary.schema.json';
import { FALLBACK_LANGUAGE_CODE, type MessageTree } from '../../src/i18n/supportedLanguages';

const INTERPOLATION_VARIABLE_PATTERN = /\{\{\s*([^}\s]+)\s*\}\}/g;

const validateLocaleDictionary = new Ajv2020({ allErrors: true }).compile<{
  nativeName: string;
  messages: MessageTree;
}>(localeDictionarySchema);

function flattenMessages(messages: MessageTree, keyPrefix = ''): Map<string, string> {
  const flatMessages = new Map<string, string>();
  for (const [messageKey, messageValue] of Object.entries(messages)) {
    const fullKey = `${keyPrefix}${messageKey}`;
    if (typeof messageValue === 'string') flatMessages.set(fullKey, messageValue);
    else
      flattenMessages(messageValue, `${fullKey}.`).forEach((text, key) =>
        flatMessages.set(key, text),
      );
  }
  return flatMessages;
}

function interpolationVariables(message: string): string {
  const variableNames = [...message.matchAll(INTERPOLATION_VARIABLE_PATTERN)].map(
    ([, variableName]) => variableName,
  );
  return [...new Set(variableNames)]
    .sort()
    .map((variableName) => `{{${variableName}}}`)
    .join(', ');
}

function describeVariables(variables: string): string {
  return variables === '' ? 'none' : variables;
}

function compareWithReference(
  languageCode: string,
  translatedMessages: Map<string, string>,
  referenceMessages: Map<string, string>,
): string[] {
  const problems: string[] = [];
  for (const [messageKey, referenceText] of referenceMessages) {
    const translatedText = translatedMessages.get(messageKey);
    if (translatedText === undefined) {
      problems.push(`missing key "${messageKey}" in "${languageCode}"`);
      continue;
    }
    const expectedVariables = interpolationVariables(referenceText);
    const actualVariables = interpolationVariables(translatedText);
    if (expectedVariables !== actualVariables) {
      problems.push(
        `variables of key "${messageKey}" in "${languageCode}" are ${describeVariables(actualVariables)} but English uses ${describeVariables(expectedVariables)}`,
      );
    }
  }
  for (const messageKey of translatedMessages.keys()) {
    if (!referenceMessages.has(messageKey)) {
      problems.push(`unexpected key "${messageKey}" in "${languageCode}"`);
    }
  }
  return problems;
}

export function findLocaleDictionaryProblems(dictionaries: Record<string, unknown>): string[] {
  const problems: string[] = [];
  const validMessagesByLanguage = new Map<string, Map<string, string>>();

  for (const [languageCode, dictionary] of Object.entries(dictionaries)) {
    if (validateLocaleDictionary(dictionary)) {
      validMessagesByLanguage.set(languageCode, flattenMessages(dictionary.messages));
    } else {
      const schemaErrors = (validateLocaleDictionary.errors ?? [])
        .map((schemaError) => `${schemaError.instancePath || '/'} ${schemaError.message ?? ''}`)
        .join('; ');
      problems.push(`invalid dictionary "${languageCode}": ${schemaErrors}`);
    }
  }

  if (!(FALLBACK_LANGUAGE_CODE in dictionaries)) {
    return [...problems, `missing reference dictionary "${FALLBACK_LANGUAGE_CODE}"`];
  }
  const referenceMessages = validMessagesByLanguage.get(FALLBACK_LANGUAGE_CODE);
  if (referenceMessages === undefined) return problems;

  for (const [languageCode, translatedMessages] of validMessagesByLanguage) {
    if (languageCode === FALLBACK_LANGUAGE_CODE) continue;
    problems.push(...compareWithReference(languageCode, translatedMessages, referenceMessages));
  }
  return problems;
}
