# Contract: Content set document format (schema v1.0)

**Consumers**: mobile app (004, 009), backend/API (011–012), import/export (016), MCP (017),
CI. **Machine-readable source**: `packages/content-model/schema/content-set.v1.schema.json`
(generated, JSON Schema draft 2020-12). Field semantics: [data-model.md](../data-model.md).

## Envelope

- Encoding: UTF-8 JSON, one content set per file, file name `*.content-set.json`.
- Root keys: `$schema?`, `schemaVersion`, `languages`, `packs`, `categories`, `tasks`,
  `extensions?`. No other root keys.
- Text fields are NFC-normalized by the validator before length checks; writers SHOULD
  store NFC.

## Versioning rules (FR-002, US5)

| Change | Version bump | Example |
|--------|--------------|---------|
| New optional field, new closed-list value, new tag, relaxed limit | minor (`1.0` → `1.1`) | add icon `star`; raise body limit to 300 |
| Removed/renamed field, new required field, tightened limit, changed tag meaning, inflection tags | major (`1.x` → `2.0`) + documented migration | player gender (phase 5) |

Validator v`1.N` accepts `1.0`…`1.N`; rejects `1.(N+1)+` and any other major with a single
explanatory error. Published rules live in `packages/content-model/docs/schema-versioning.md`.

## Minimal valid example

```json
{
  "$schema": "../schema/content-set.v1.schema.json",
  "schemaVersion": "1.0",
  "languages": [
    { "code": "pl", "nativeName": "Polski" },
    { "code": "en", "nativeName": "English" }
  ],
  "packs": [
    {
      "id": "starter",
      "revision": 1,
      "origin": { "kind": "ai", "source": "content-agent" },
      "status": "published",
      "accessPlan": "free",
      "localizations": {
        "pl": {
          "name": "Na start",
          "description": "Zadania na dobry początek wieczoru.",
          "provenance": { "kind": "original", "verification": "auto-verified" }
        },
        "en": {
          "name": "Starter",
          "description": "Challenges to kick off the evening.",
          "provenance": {
            "kind": "machine-translation",
            "sourceLanguage": "pl",
            "machineTranslationProvider": "example-mt-model",
            "verification": "unverified"
          }
        }
      }
    }
  ],
  "categories": [
    {
      "id": "basics",
      "revision": 1,
      "origin": { "kind": "human" },
      "status": "published",
      "packId": "starter",
      "icon": "sparkles",
      "accent": "pink",
      "displayOrder": 0,
      "isAdultOnly": false,
      "localizations": {
        "pl": {
          "name": "Podstawowe",
          "description": "Na dobry początek",
          "provenance": { "kind": "original", "verification": "human-verified" }
        },
        "en": {
          "name": "The basics",
          "description": "A great place to start",
          "provenance": {
            "kind": "human-translation",
            "sourceLanguage": "pl",
            "verification": "human-verified"
          }
        }
      }
    }
  ],
  "tasks": [
    {
      "id": "compliment-marathon",
      "revision": 1,
      "origin": { "kind": "ai", "source": "content-agent" },
      "status": "published",
      "categoryId": "basics",
      "audience": "single",
      "intensity": "mild",
      "isAdultOnly": false,
      "referencesDrinking": false,
      "sourceLanguage": "pl",
      "localizations": {
        "pl": {
          "title": "Komplementy",
          "body": "{gracz}, powiedz trzy komplementy. Adresat: {losowy_gracz}. {timer:30}",
          "provenance": { "kind": "original", "verification": "auto-verified" }
        },
        "en": {
          "title": "Compliments",
          "body": "{gracz}, give three compliments. Recipient: {losowy_gracz}. {timer:30}",
          "provenance": {
            "kind": "human-translation",
            "sourceLanguage": "pl",
            "verification": "human-verified"
          }
        }
      }
    }
  ]
}
```

## Ongoing, sponsored and alternative-penalty fragments

Fragments omit common fields for brevity; complete documents live in
`packages/content-model/examples/sample-content-set.json`.

```json
{
  "id": "wave-before-sip",
  "audience": "single",
  "referencesDrinking": true,
  "ongoing": { "endCondition": { "kind": "spin-count", "minSpins": 5, "maxSpins": 10 } },
  "localizations": {
    "pl": {
      "title": "Machanie",
      "body": "{gracz}, od teraz przed napiciem się trzeba komuś pomachać. Cel machania: {losowy_gracz}.",
      "alternativeBody": "{gracz}, od teraz przed każdą swoją turą trzeba komuś pomachać. Cel machania: {losowy_gracz}.",
      "endText": "{gracz}, koniec machania!",
      "provenance": { "kind": "original", "verification": "auto-verified" }
    }
  }
}
```

```json
{
  "id": "crew-toast-partner",
  "audience": "everyone",
  "sponsorship": { "sponsorName": "Example Partner" },
  "ongoing": { "endCondition": { "kind": "duration", "minutes": 15 } },
  "localizations": {
    "en": {
      "title": "Crew rule",
      "body": "{wszyscy}: for the next while, every toast has a theme. Theme picked by: {sponsor}.",
      "endText": "The toast-theme rule is over. Sponsor: {sponsor}.",
      "provenance": { "kind": "original", "verification": "auto-verified" }
    }
  }
}
```

## Template text grammar

```text
template   := ( literal | tag )*
literal    := any character except "{" and "}"
tag        := "{" name ( ":" parameter )? "}"
name       := [a-z] [a-z0-9_]*
parameter  := [0-9]+            ; only tags declaring an integer parameter (timer)
```

Tag names, parameters and context rules: generated `schema/content-vocabulary.v1.json`
and [research R6](../research.md#r6-tag-catalog-semantics).
