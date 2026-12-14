# Evidence: 002 content model

Agent checks from `quickstart.md` §8 (constitution VIII), performed during `/speckit-implement`.

## Quality gates and quickstart §1–§7

- `npm run verify` → exit 0 (Prettier, ESLint, jscpd 0 clones, typecheck, 132 mobile Jest tests,
  423 `@spinzy/content-model` tests).
- §2 sample: exit 0, 0 errors / 0 warnings in `authoring`, `release` and `--format json`.
- §3 `timer.out-of-range` fixture: exit 1. §4 unsupported major / unreadable: exit 1 with a single
  issue each; missing file: exit 2 with a one-line stderr message.
- §5 third language (`de`): valid, warnings only, completeness 16.7 % tasks; no `src/` change.
- §7 `npm run generate` twice: generated schema, vocabulary and guide sections byte-identical.

## SC-003 — agent fixes invalid fixtures from JSON reports only

**Setup**: copies of all 40 invalid fixtures plus their JSON reports (each generated in the
fixture's manifest mode); the agent could read only these files and made one fix attempt per
fixture without running the validator. Re-validated with the library in the same mode.

**Result: PASS — 38 of 39 reported issues fixed (97.4 % ≥ 90 %).**

- Not fixed: `public-layer.word-list-missing` — the fix lives in
  `data/public-layer-forbidden-words.json`, outside the content set the agent was allowed to edit.
- Follow-up structure errors (9) appear only in `document.unreadable` (truncated file) and
  `document.not-a-content-set` (no content at all): the original content cannot be recovered from
  any report, so the agent closed the documents with the minimum it could infer.
- A first attempt was discarded: the report for the release-mode fixture had been generated in
  authoring mode (setup error), and the agent's edit tool overwrote six files with the edited
  fragment only. With corrected setup the rerun above was made with fresh copies and a fresh agent.

**Message feedback from the agent** (candidates for later wording improvements, no rule change):

- `text.too-long`: say how visible characters are counted (whitespace, emoji, tags).
- `tag.not-allowed-for-audience` / `tag.not-allowed-in-field`: `expected` values are terse; name
  the allowed audiences or fields explicitly.
- `schema.unsupported-minor-version`: mention lowering `schemaVersion` when no newer features are used.
- `public-layer.word-list-missing`: say that the fix is in the word-list data file.
- `reference.undeclared-language`: offer removing the localization as an alternative.
- `document.unreadable`: hint that the file may be truncated.

## SC-007 — 10 tasks written from `authoring-guide.en.md` only

**Setup**: the agent received only `authoring-guide.en.md` and a copy of the sample, and appended
10 PL/EN tasks (everyone, ongoing, timed, drinking with `alternativeBody`, `{numer_rundy}`,
`{liczba_graczy}`, daring 18+, two- and three-player tags).

**Result: PASS.**

- Validation of the extended copy: 0 errors, 0 warnings (22 tasks).
- Placement review: every player tag stands as the addressee at the start of a sentence or after a
  colon label (`base-form`), numbers follow a label (`agreement-neutral-number`), timers are last
  (`standalone`); no tag in a position its placement forbids.
- Gender review: no gendered verbs, adjectives or participles referring to players; adjectives
  agree with „osoba”. One minor remark: „reszta wybiera zwycięzcę” uses the generic masculine noun
  „zwycięzca”; neutral alternative: „reszta oklaskami wskazuje, kto wygrywa”.
- The agent noted that the guide said alcohol tasks are 18+ “by nature” while the sample keeps
  drinking tasks with `isAdultOnly: false`. Fixed: both guides now state that `referencesDrinking`
  is independent of `isAdultOnly`; the „zwycięzca” pattern was added to the Polish guide's pairs.
