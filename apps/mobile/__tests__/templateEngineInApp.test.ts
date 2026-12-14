import {
  createSeededRandomSource,
  findTagLanguageData,
  resolveTaskTemplate,
} from '@spinzy/template-engine';

// Same request and expected result as in Node (packages/template-engine); proves the workspace
// TypeScript source and its JSON language data run unchanged through the app's Jest/Babel setup.
describe('template engine in the app runtime', () => {
  it('resolves a seeded template exactly like Node', () => {
    const result = resolveTaskTemplate({
      template: {
        text: '{gracz} i {losowy_gracz}: {wszyscy} patrzą! {timer:30}',
        languageCode: 'pl',
        context: { audience: 'single', field: 'body', isSponsored: false, isOngoing: false },
      },
      languageData: findTagLanguageData('pl'),
      game: {
        players: [
          { id: 'p1', name: 'Ania' },
          { id: 'p2', name: 'Bartek' },
          { id: 'p3', name: 'Celina' },
          { id: 'p4', name: 'Darek' },
        ],
        drawnPlayerId: 'p1',
        roundNumber: 1,
      },
      randomSource: createSeededRandomSource(42),
    });

    expect(result).toEqual({
      kind: 'resolved',
      text: 'Ania i Celina: wszyscy patrzą! 30 s',
      personBinding: { gracz: 'p1', losowy_gracz: 'p3' },
      timerSeconds: 30,
    });
  });
});
