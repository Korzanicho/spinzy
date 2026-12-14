# Spinzy content authoring guide (EN)

This guide is for everyone who writes or reviews Spinzy content: packs, categories and tasks.
The machine-readable contract is the JSON Schema
[`../schema/content-set.v1.schema.json`](../schema/content-set.v1.schema.json); the closed lists
and limits below are generated from the same source as that schema, so they never drift.
Polish version: [`authoring-guide.pl.md`](authoring-guide.pl.md).

## Content set structure

A content set is one JSON document with `schemaVersion`, `languages`, `packs`, `categories` and
`tasks`. Every element has a stable `id` (lowercase kebab-case, never reused), a `status`
(`draft` → `in-review` → `published` → `retired`), a `revision` (increment it on every change),
an `origin` (who created it) and one entry in `localizations` per supported language.

Only `published` elements reach players. Retired elements stay in the file so that old ids are
never reused. Unknown keys are rejected everywhere except inside `extensions`.

## Writing gender-neutral texts

Spinzy does not know the players' gender. Every text must read correctly for anyone, so avoid
forms that reveal or assume gender. In English this mostly means using _they_ and the player's
name instead of _he_/_she_, and neutral nouns (_partner_, _person_) instead of gendered ones.

- ❌ `{gracz}, show us his best dance move.` → ✅ `{gracz}, show us your best dance move.`
- ❌ `{losowy_gracz} must kiss her neighbour.` → ✅ `{losowy_gracz} high-fives the person on the left.`
- ❌ `The youngest guy drinks.` → ✅ `The youngest player drinks.`

Polish is much stricter here; see the Polish guide for the full list of patterns.

## Using tags

Tags are placeholders that the app fills in when a task is drawn. Write them exactly as listed,
with braces. Rules that the validator enforces:

- no tags in `title`;
- `{gracz}` only in tasks for a single player (`audience: single`);
- `{sponsor}` only in sponsored tasks;
- at most one `{timer:N}` per text, never in `endText` and never in ongoing tasks;
- every localization of a task uses the same set of tags;
- `{losowy_gracz_2}` only when a text of the same localization also uses `{losowy_gracz}`;
- the number of players a task needs is derived from its tags: every person tag (column
  "Person") names a different player, so a task needs as many players as it has distinct person
  tags across `body`, `alternativeBody` and `endText` of one localization, and never fewer
  than 2.

<!-- generated:tags -->
| Tag | Parameter | Person | Audiences | Placement | Constraints | Meaning | Example |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `{gracz}` | — | yes | `single` | `base-form` | — | Name of the player whose turn it is. | `{gracz}, tell a joke.` |
| `{losowy_gracz}` | — | yes | `single`, `everyone` | `base-form` | — | Name of a random other player. | `{gracz}, pick a song. Partner: {losowy_gracz}.` |
| `{losowy_gracz_2}` | — | yes | `single`, `everyone` | `base-form` | — | Name of a second random player, different from {losowy_gracz}. | `Duel: {losowy_gracz} vs {losowy_gracz_2}.` |
| `{nastepny_gracz}` | — | yes | `single`, `everyone` | `base-form` | — | Name of the player whose turn comes next. | `Judge of this round: {nastepny_gracz}.` |
| `{wszyscy}` | — | — | `single`, `everyone` | `base-form` | — | The whole group (rendered as a group label, e.g. "Everyone"). | `{wszyscy}: cheers!` |
| `{timer:N}` | integer 5–300 s | — | `single`, `everyone` | `standalone` | only in `body`, `alternativeBody`; at most 1 per text; not in ongoing tasks | Countdown timer with the given number of seconds; makes the task timed. | `Name ten car brands. {timer:30}` |
| `{liczba_graczy}` | — | — | `single`, `everyone` | `agreement-neutral-number` | — | Number of players in the game. | `Players: {liczba_graczy}.` |
| `{numer_rundy}` | — | — | `single`, `everyone` | `agreement-neutral-number` | — | Number of the current round. | `Round {numer_rundy}: switch seats.` |
| `{sponsor}` | — | — | `single`, `everyone` | `base-form` | only in sponsored tasks | Sponsor name from the task sponsorship; only in sponsored tasks. | `Sponsor: {sponsor}.` |
<!-- /generated:tags -->

## Tag positions

Phase 1 renders tags without inflection, so each tag may only stand where its uninflected form
is grammatical in every language. The `placement` column above tells you which rule applies.

### `base-form`

Player names stay in their base form. Put them where no case ending is needed: at the start of a
sentence as the addressee, after a colon, or in a list.

- ✅ `{gracz}, tell a joke.`
- ✅ `Partner: {losowy_gracz}.`
- ❌ `Give {losowy_gracz}'s glass to {gracz}.` (possessive form of the name)

### `agreement-neutral-number`

Numbers must not force agreement of the surrounding words. Use them after a label or a colon.

- ✅ `Players: {liczba_graczy}.`
- ✅ `Round {numer_rundy}: switch seats.`
- ❌ `{liczba_graczy} players drink.` (the noun must agree with the number)

### `standalone`

The timer is shown as a separate control. Put it at the end of the text, never inside a sentence.

- ✅ `Name ten car brands. {timer:30}`
- ❌ `You have {timer:30} to name ten car brands.`

## Limits

All lengths count Unicode characters after tags are written as-is.

<!-- generated:limits -->
| Limit | Value |
| --- | --- |
| `elementId` | length ≥ 3, length ≤ 64 |
| `languageNativeName` | length ≤ 32 |
| `originSource` | length ≤ 200 |
| `machineTranslationProvider` | length ≤ 100 |
| `packName` | length ≤ 32 |
| `packDescription` | length ≤ 160 |
| `categoryName` | length ≤ 24 |
| `categoryDescription` | length ≤ 60 |
| `sponsorName` | length ≤ 40 |
| `taskTitle` | length ≤ 40 |
| `taskBody` | length ≤ 280 |
| `taskAlternativeBody` | length ≤ 280 |
| `taskEndText` | length ≤ 160 |
| `ongoingSpins` | value ≥ 1, value ≤ 50 |
| `ongoingMinutes` | value ≥ 1, value ≤ 120 |
| `timerSeconds` | value ≥ 5, value ≤ 300 |
| `taskMinimumPlayers` | value ≥ 2 |
<!-- /generated:limits -->

## Closed lists

Only the values below are accepted.

<!-- generated:closed-lists -->
| List | Allowed values |
| --- | --- |
| `accessPlans` | `free`, `premium`, `paid`, `sponsored` |
| `categoryAccents` | `pink`, `blue`, `lime` |
| `categoryIcons` | `sparkles`, `smile`, `flame`, `heart`, `camera`, `party` |
| `ongoingEndConditionKinds` | `spin-count`, `duration` |
| `originKinds` | `human`, `ai`, `import` |
| `provenanceKinds` | `original`, `human-translation`, `machine-translation` |
| `tagPlacements` | `base-form`, `agreement-neutral-number`, `standalone` |
| `taskAudiences` | `single`, `everyone` |
| `taskIntensities` | `mild`, `standard`, `daring` |
| `taskLocalizationTemplateFields` | `body`, `alternativeBody`, `endText` |
| `verificationStatuses` | `unverified`, `auto-verified`, `human-verified` |
| `workflowStatuses` | `draft`, `in-review`, `published`, `retired` |
<!-- /generated:closed-lists -->

## Intensity and 18+

`intensity` describes how bold a task is: `mild`, `standard` or `daring`. Mark a task
`isAdultOnly` when it is only suitable for adults; a task in an 18+ category is always 18+.
Mentions of drinking are flagged separately with `referencesDrinking`; that flag does not by
itself make a task 18+.

## Safety rules

Never write tasks that:

- ask for anything dangerous, illegal or physically risky;
- humiliate, shame or target a player's appearance, body or identity;
- pressure anyone to drink, drink more or drink faster;
- require touching another person without a clear way to refuse.

Every task must be refusable without social cost.

## Public layer

Pack and category names, descriptions and icons are visible in app stores and on the home
screen. They must not mention alcohol. Every language in `languages` needs a word list for this
check; a missing list produces `public-layer.word-list-missing`.

## Alternative penalties

When a task mentions drinking (`referencesDrinking: true`), you may add an `alternativeBody`
(recommended) that replaces drinking with points or a different task. It must use exactly the same tags as `body`.

- `body`: `{gracz}, drink or tell a secret.`
- `alternativeBody`: `{gracz}, lose a point or tell a secret.`

## Sponsored and ongoing tasks

- A **sponsored** task has `sponsorship.sponsorName` and may use `{sponsor}`.
- An **ongoing** task (`ongoing`) stays active for a number of spins or minutes and needs an
  `endText` shown when it ends. Ongoing tasks cannot have a timer.

## Provenance and verification

Every localization records `provenance`: `original`, `human-translation` or
`machine-translation` (with `sourceLanguage` and `provider`). Machine translations start as
`unverified`; a reviewer sets `human-verified` after checking them.

## Writer contracts

Tools that write content sets (editors, importers, AI generators) must:

- keep ids stable and never reuse retired ids;
- increment `revision` on every change;
- record `origin` and `provenance` truthfully;
- run the validator before saving and refuse to publish a set with errors.

## Validation workflow

```sh
npm run content:validate -- path/to/content-set.json
```

Exit code `0` means valid, `1` means errors, `2` means the file could not be read. Warnings do
not block publishing but should be reviewed. Add `--format json` for machine-readable output.

Schema changes follow [`schema-versioning.md`](schema-versioning.md).
