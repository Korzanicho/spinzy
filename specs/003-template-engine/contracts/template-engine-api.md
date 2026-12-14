# Contract: `@spinzy/template-engine` public API

Package: `packages/template-engine`, entry `src/index.ts`. Pure TypeScript, no I/O, no
`Intl.Segmenter` on the rendering path (research R2). Types: [data-model.md](../data-model.md).

## Functions

```ts
function resolveTaskTemplate(request: ResolutionRequest): TemplateResolution;

function checkTemplatePlayability(input: {
  localizations: readonly (readonly string[])[]; // per localization: all template texts of the task
  playerCount: number;
}): Playability;

function validateTaskTemplate(
  text: string,
  context: TemplateContext,
  localizationTexts?: readonly string[], // all texts of the same localization (body, alternativeBody, endText); defaults to [text]
): TemplateTagIssue[];

function createSeededRandomSource(seed: number): RandomSource;

function findTagLanguageData(languageCode: string): TagLanguageData | undefined;
```

## Guarantees

- **Never throws** for content or game-state problems; returns `unresolvable` /
  `not-playable` / issues. Throws only for programming errors: `randomSource` returns a
  value outside `[0, 1)` or `NaN` (`RangeError`).
- **No partial output** (FR-014): `resolved.text` contains no unresolved tag; on any issue
  there is no text.
- **All issues at once** (FR-015): template issues (all of them) are returned together; if
  the template is valid, all context issues are returned together.
- **Deterministic** (FR-011): equal inputs and an equally seeded `randomSource` give a
  deep-equal result. At most one `randomSource()` call per unbound random tag, in the order
  `losowy_gracz`, `losowy_gracz_2`.
- **Distinct persons** (FR-005): values of different player tags in one result are
  different player ids; repeated occurrences of the same tag share one id.
- **Literal values** (FR-010): names, sponsor name and language words are inserted
  unchanged and never parsed.
- **Same assessment as the validator** (FR-016): `validateTaskTemplate(text, ctx,
  localizationTexts)` returns the same codes and positions that `validateContentSet`
  reports for that text. `tag.second-random-player-without-first` is judged over
  `localizationTexts` and reported only on the first text containing `{losowy_gracz_2}`,
  exactly like the validator. `checkTemplatePlayability({ localizations, playerCount })
  .minimumPlayers === deriveMinimumPlayers(task)` when `localizations` holds the texts of
  every localization of the task (`max(GAME_MINIMUM_PLAYERS, max over localizations of
  countDistinctPlayerTags)`). Audience does not affect the minimum.
- **Resolution of a single text**: `resolveTaskTemplate` checks
  `tag.second-random-player-without-first` on its own text, and skips the check when
  `personBinding.losowy_gracz` is present (end text or alternative body reusing the body's
  binding).

## Tag values

| Tag | Value |
|-----|-------|
| `{gracz}` | name of bound or drawn player |
| `{nastepny_gracz}` | name of player after the anchor (bound `gracz`, else drawn / current-turn player), cyclic |
| `{losowy_gracz}`, `{losowy_gracz_2}` | uniform draw from players not bound to another tag |
| `{wszyscy}` | `everyoneWord`; first code point upper-cased (`toLocaleUpperCase(languageCode)`) when the rendered output so far matches `^\s*$` or `[.!?]\s+$` |
| `{timer:N}` | `timerLabel` with `{seconds}` replaced by `N`; `timerSeconds = N` |
| `{liczba_graczy}` | `players.length` as plain digits |
| `{numer_rundy}` | `roundNumber` as plain digits |
| `{sponsor}` | `sponsorName` |

## Issue codes (closed list)

Codes shared with the 002 validator (same meaning, same source — `findTemplateTagIssues`):

| Code | When | Details |
|------|------|---------|
| `tag.syntax` | unclosed/stray brace, malformed name, missing/unexpected parameter | `textPosition` |
| `tag.unknown` | name not in catalog | `tagName`, `textPosition`, `expected` = catalog names |
| `tag.not-allowed-for-audience` | e.g. `{gracz}` in an everyone task | `expected` audiences, `actual` |
| `tag.not-allowed-in-field` | e.g. `{timer}` in `endText` | `expected` fields, `actual` |
| `tag.sponsor-outside-sponsored-task` | `{sponsor}` in a non-sponsored task | |
| `timer.out-of-range` | N outside 5–300 | `expected` [min, max], `actual` |
| `timer.multiple` | more than one timer tag | |
| `timer.in-ongoing-task` | timer in an ongoing task | |
| `tag.second-random-player-without-first` | `{losowy_gracz_2}` without `{losowy_gracz}` (**new in 002 too**) | `tagName` = `losowy_gracz` (missing) |

Engine-only codes (need game data):

| Code | When | Details |
|------|------|---------|
| `game.not-enough-players` | players < derived minimum | `expected` = minimum, `actual` = count |
| `game.invalid-context` | empty players, duplicate ids, missing/unknown drawn or current-turn id, round < 1 or non-integer, duplicate ids in binding | `actual` = offending field |
| `tag.value-missing` | `{sponsor}` without `sponsorName` | `tagName` |
| `language.tag-data-missing` | `{wszyscy}` or `{timer:N}` without `languageData`, or `languageData.languageCode` ≠ `template.languageCode` | `tagName`, `expected` = template language, `actual` = data language (when present) |
| `binding.player-not-in-game` | bound id not in `players` | `tagName`, `actual` = id |

The validator (002) never emits engine-only codes.

## Example

```ts
const result = resolveTaskTemplate({
  template: {
    text: '{gracz}, wybierz: {losowy_gracz} czy {losowy_gracz_2}? {timer:30}',
    languageCode: 'pl',
    context: { audience: 'single', field: 'body', isSponsored: false, isOngoing: false },
  },
  languageData: findTagLanguageData('pl'),
  game: {
    players: [
      { id: 'p1', name: 'Ania' }, { id: 'p2', name: 'Bartek' },
      { id: 'p3', name: 'Celina' }, { id: 'p4', name: 'Darek' },
    ],
    drawnPlayerId: 'p1',
    roundNumber: 1,
  },
  randomSource: createSeededRandomSource(42),
});
// → { kind: 'resolved', text: 'Ania, wybierz: Darek czy Bartek? 30 s',
//     personBinding: { gracz: 'p1', losowy_gracz: 'p4', losowy_gracz_2: 'p2' },
//     timerSeconds: 30 }   (names depend on the seed)
```
