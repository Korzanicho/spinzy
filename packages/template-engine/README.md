# @spinzy/template-engine

Turns a task template such as `{gracz}, pick a song with {losowy_gracz}. {timer:30}` into the
text of a card for the current game. Pure TypeScript: no I/O, no network, no storage, no
logging, no state between calls. Randomness is injected, so every result is reproducible.

Template rules come from `@spinzy/content-model/template-tags` (the zod-free subpath), so the
engine and the content validator always judge a template the same way.

## Layout

| Path                | Contents                                                          |
| ------------------- | ----------------------------------------------------------------- |
| `src/resolution/`   | `resolveTaskTemplate`: checks, person binding, rendering          |
| `src/playability/`  | `checkTemplatePlayability`: minimum players without drawing       |
| `src/validation/`   | `validateTaskTemplate`: template issues without game data         |
| `src/randomness/`   | `createSeededRandomSource` (mulberry32)                           |
| `src/languageData/` | `findTagLanguageData` over `data/tag-language-data.json`          |
| `data/`             | Per-language words for `{wszyscy}` and `{timer:N}`                |
| `tests/`            | Node test runner suites; `fixtures/broken-templates.json` samples |

## API

```ts
import {
  checkTemplatePlayability,
  createSeededRandomSource,
  findTagLanguageData,
  resolveTaskTemplate,
  validateTaskTemplate,
} from '@spinzy/template-engine';

const result = resolveTaskTemplate({
  template: {
    text: '{gracz} i {losowy_gracz}: komplementujcie się nawzajem. {timer:30}',
    languageCode: 'pl',
    context: { audience: 'single', field: 'body', isSponsored: false, isOngoing: false },
  },
  languageData: findTagLanguageData('pl'),
  game: { players, drawnPlayerId: 'p1', roundNumber: 1 },
  randomSource: Math.random, // or createSeededRandomSource(seed) for tests and replays
});
// { kind: 'resolved', text, personBinding, timerSeconds: 30 } or { kind: 'unresolvable', issues }
```

- `resolveTaskTemplate(request)` never throws for content or game problems and never returns
  partial text. It throws `RangeError` only when `randomSource` returns a value outside `[0, 1)`
  or `NaN`. It calls `randomSource` at most once per unbound random tag, `{losowy_gracz}` first.
- Pass the returned `personBinding` when resolving the `endText` or `alternativeBody` of the same
  task to keep the same persons; only unbound tags are drawn.
- `checkTemplatePlayability({ localizations, playerCount })` gives the minimum player count
  (equal to `deriveMinimumPlayers` of the validator) without drawing.
- `validateTaskTemplate(text, context, localizationTexts?)` returns every template issue without
  game data, with the same codes and positions as `validateContentSet`.

Full contract: [`specs/003-template-engine/contracts/template-engine-api.md`](../../specs/003-template-engine/contracts/template-engine-api.md).

## Tag values

| Tag                                  | Value                                                                       |
| ------------------------------------ | --------------------------------------------------------------------------- |
| `{gracz}`                            | bound player, else the drawn player                                         |
| `{nastepny_gracz}`                   | player after `{gracz}` (or the drawn / current-turn player), cyclic         |
| `{losowy_gracz}`, `{losowy_gracz_2}` | uniform draw from players not bound to another tag                          |
| `{wszyscy}`                          | `everyoneWord`, first letter upper-cased at the start of a sentence         |
| `{timer:N}`                          | `timerLabel` with `{seconds}` → `N`; the result also carries `timerSeconds` |
| `{liczba_graczy}`, `{numer_rundy}`   | player count, round number                                                  |
| `{sponsor}`                          | `sponsorName`                                                               |

Values (names, sponsor name, language words) are inserted literally and never parsed.

## Issue codes

Shared with the content validator: `tag.syntax`, `tag.unknown`, `tag.not-allowed-for-audience`,
`tag.not-allowed-in-field`, `tag.sponsor-outside-sponsored-task`, `timer.out-of-range`,
`timer.multiple`, `timer.in-ongoing-task`, `tag.second-random-player-without-first`.

Engine only (need game data):

| Code                         | When                                                                                            |
| ---------------------------- | ----------------------------------------------------------------------------------------------- |
| `game.not-enough-players`    | fewer players than distinct persons (tags in the text plus bound tags), never below 2           |
| `game.invalid-context`       | empty or duplicate `players`, missing anchor player, bad `roundNumber`, inconsistent binding    |
| `binding.player-not-in-game` | a bound player is no longer in `players`                                                        |
| `tag.value-missing`          | `{sponsor}` without a non-blank `sponsorName`                                                   |
| `language.tag-data-missing`  | `{wszyscy}` / `{timer:N}` without language data of the template language (no fallback language) |

Template issues are returned together; game-context issues are reported only for a valid
template, also all together. Messages are English and actionable.

## Adding a language

Add an entry to `data/tag-language-data.json`:

```json
"de": { "everyoneWord": "alle", "timerLabel": "{seconds} Sek." }
```

`everyoneWord` is the lower-case mid-sentence form; capitalization follows the language
(`toLocaleUpperCase`). `timerLabel` contains `{seconds}` exactly once. No code change is needed;
`tests/findTagLanguageData.test.ts` checks every entry.

## Privacy

Player names exist only in the request and the returned text. The engine stores nothing, sends
nothing and logs nothing; lint forbids network modules and `console` in `src/`.

## Tests

```bash
npm test --workspace @spinzy/template-engine
```

Fails unless coverage of `src/**` is 100 % for lines, branches and functions.
