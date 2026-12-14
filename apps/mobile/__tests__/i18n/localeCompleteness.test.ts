import path from 'node:path';
import { findLocaleDictionaryProblems } from '../support/localeCompleteness';
import { readLocaleDictionaries } from '../support/readLocaleDictionaries';

const SHIPPED_LOCALES_DIRECTORY = path.resolve(__dirname, '../../src/i18n/locales');

const englishDictionary = {
  nativeName: 'English',
  messages: { home: { greeting: 'Hello {{playerName}}', newGame: 'New game' } },
};

describe('Locale dictionary completeness', () => {
  it('finds no problems in the shipped dictionaries', () => {
    expect(findLocaleDictionaryProblems(readLocaleDictionaries(SHIPPED_LOCALES_DIRECTORY))).toEqual(
      [],
    );
  });

  it('reports a key missing from a translation', () => {
    const polishDictionary = {
      nativeName: 'Polski',
      messages: { home: { greeting: 'Cześć {{playerName}}' } },
    };
    expect(findLocaleDictionaryProblems({ en: englishDictionary, pl: polishDictionary })).toEqual([
      'missing key "home.newGame" in "pl"',
    ]);
  });

  it('reports a key that English does not define', () => {
    const polishDictionary = {
      nativeName: 'Polski',
      messages: { home: { greeting: 'Cześć {{playerName}}', newGame: 'Nowa gra', exit: 'Wyjdź' } },
    };
    expect(findLocaleDictionaryProblems({ en: englishDictionary, pl: polishDictionary })).toEqual([
      'unexpected key "home.exit" in "pl"',
    ]);
  });

  it('reports interpolation variables that differ from English', () => {
    const polishDictionary = {
      nativeName: 'Polski',
      messages: { home: { greeting: 'Cześć {{name}}', newGame: 'Nowa gra' } },
    };
    expect(findLocaleDictionaryProblems({ en: englishDictionary, pl: polishDictionary })).toEqual([
      'variables of key "home.greeting" in "pl" are {{name}} but English uses {{playerName}}',
    ]);
  });

  it('reports a dictionary that breaks the schema', () => {
    const polishDictionary = { messages: { home: { greeting: '', newGame: 'Nowa gra' } } };
    expect(findLocaleDictionaryProblems({ en: englishDictionary, pl: polishDictionary })).toEqual(
      expect.arrayContaining([expect.stringMatching(/^invalid dictionary "pl": /)]),
    );
  });

  it('reports a missing English reference dictionary', () => {
    expect(findLocaleDictionaryProblems({ pl: englishDictionary })).toEqual([
      'missing reference dictionary "en"',
    ]);
  });
});
