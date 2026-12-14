# Content schema versioning

Every content set declares the schema it was written for in `schemaVersion`, a `major.minor`
string such as `"1.0"`. This document defines how that version evolves and what each validator
accepts. The authoring guides ([EN](authoring-guide.en.md), [PL](authoring-guide.pl.md)) describe
the current version.

## Version format

`schemaVersion` must match `major.minor`: two non-negative integers without leading zeros,
separated by one dot. `"1"`, `"1.0.0"`, `"v1.0"` and `"01.0"` are rejected with a single
`structure.invalid-value` at `/schemaVersion`, and validation stops there.

## When to bump which number

| Change                                                                                                       | Version bump                                  | Example                                   |
| ------------------------------------------------------------------------------------------------------------ | --------------------------------------------- | ----------------------------------------- |
| New optional field, new closed-list value, new tag, relaxed limit                                            | minor (`1.0` → `1.1`)                         | add category icon `star`; raise the task body limit to 300 |
| Removed or renamed field, new required field, tightened limit, changed tag meaning, inflection/gender tags | major (`1.x` → `2.0`) + documented migration | player gender and inflected names         |

A minor change never makes an existing valid content set invalid. Anything that can do so is a
major change.

## What a validator accepts

A validator built for schema `M.N`:

- accepts `M.0` … `M.N`;
- rejects `M.(N+1)` and newer with `schema.unsupported-minor-version` ("update the validator");
- rejects every other major with `schema.unsupported-major-version` ("convert the file or use a
  matching validator").

Each rejection is one readable error at `/schemaVersion`; no further checks run, because the
rest of the document cannot be interpreted reliably. The current validator supports
`SUPPORTED_SCHEMA_VERSION` from `src/schemaVersion.ts`; `checkSchemaVersion(declared, supported)`
implements the rule above.

## Making a minor change

1. Change the single source in `src/vocabulary/` (`closedLists.ts`, `tagCatalog.ts`,
   `contentLimits.ts`) or add the optional field to `src/contentSet/contentSetSchema.ts`.
2. Bump the minor number of `SUPPORTED_SCHEMA_VERSION`.
3. Run `npm run generate --workspace @spinzy/content-model` to refresh the JSON Schema, the
   vocabulary file and the generated sections of the authoring guides.
4. Add tests for the new value or field and update the sample if it should demonstrate it.

## Making a major change

1. Bump the major number of `SUPPORTED_SCHEMA_VERSION` and reset the minor to `0`.
2. Write a migration note in this document: what changed, why, and how to convert a `M.x` set
   (preferably with a conversion script).
3. Regenerate the artifacts; the schema file name changes with the major (see below), so the old
   schema stays available for old content.

## Stable rule codes

Rule codes such as `tag.unknown` or `text.too-long` are part of the public contract. Tools and
reports depend on them, so a code is never renamed or reused for a different meaning. A new check
gets a new code; a removed check retires its code permanently.

## Pre-release corrections to 1.0

Before any content set was published, schema `1.0` received three corrections while the
template engine (feature 003) was designed. Strictly they tighten validation, which is a major
change, but the only existing content set was the in-repo sample, updated in the same change, so
the version stays `1.0`:

- the tag catalog field `requiredPlayers` (a number) became `designatesPlayer` (a boolean): a
  tag either names one player or not;
- the derived minimum number of players is the number of distinct person tags across `body`,
  `alternativeBody` and `endText` of one localization (maximum over localizations), never below
  2, because all texts of a task share one set of chosen players;
- new error `tag.second-random-player-without-first`: `{losowy_gracz_2}` needs `{losowy_gracz}`
  in a text of the same localization.

After the first publication such changes require a major version.

## Generated artifact names

Generated files carry the major version in their names:

- `schema/content-set.v<major>.schema.json` — the JSON Schema;
- `schema/content-vocabulary.v<major>.json` — tags, closed lists and limits.

Content sets reference the schema of their major, for example
`"$schema": "../schema/content-set.v1.schema.json"`.

## Extensions

`extensions` objects (on the content set and on every pack, category and task) are the only
place where unknown keys are accepted. Keys must be namespaced (`spinzy.panel`, `acme.import`),
values can be any JSON. Tools can store their own data there without a schema change; promoting
such data to a regular field is a normal minor or major change.

## Reserved major change: inflection and gender

Schema `1.x` renders tags without inflection, which is why every tag has a `placement`
(`base-form`, `agreement-neutral-number`, `standalone`) and texts must be gender-neutral. Support
for inflected player names or player gender (FR-028) changes the meaning of existing tags and
is therefore reserved for schema `2.0`, together with a migration note.
