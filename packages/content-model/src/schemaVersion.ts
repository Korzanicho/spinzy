export interface SchemaVersion {
  readonly major: number;
  readonly minor: number;
}

export const SUPPORTED_SCHEMA_VERSION = { major: 1, minor: 0 } as const;

const SCHEMA_VERSION_PATTERN = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;

export function parseSchemaVersion(text: string): SchemaVersion | undefined {
  const match = SCHEMA_VERSION_PATTERN.exec(text);
  if (!match) return undefined;
  return { major: Number(match[1]), minor: Number(match[2]) };
}

export function formatSchemaVersion(version: SchemaVersion): string {
  return `${version.major}.${version.minor}`;
}

export interface SchemaVersionProblem {
  readonly ruleCode:
    | 'structure.invalid-value'
    | 'schema.unsupported-major-version'
    | 'schema.unsupported-minor-version';
  readonly problem: string;
  readonly expected: string;
  readonly actual: string;
}

/**
 * The version gate (FR-002): a validator for `M.N` accepts `M.0`…`M.N` and rejects newer minors,
 * other majors and malformed versions. Returns `undefined` when the declared version is accepted.
 */
export function checkSchemaVersion(
  declared: string,
  supported: SchemaVersion = SUPPORTED_SCHEMA_VERSION,
): SchemaVersionProblem | undefined {
  const supportedText = formatSchemaVersion(supported);
  const version = parseSchemaVersion(declared);
  if (!version) {
    return {
      ruleCode: 'structure.invalid-value',
      problem: `"${declared}" is not a schema version; use "major.minor", e.g. "${supportedText}".`,
      expected: 'major.minor',
      actual: declared,
    };
  }
  if (version.major !== supported.major) {
    return {
      ruleCode: 'schema.unsupported-major-version',
      problem: `schema version ${declared} is not supported by this validator (supports ${supported.major}.x); convert the file or use a matching validator.`,
      expected: `${supported.major}.x`,
      actual: declared,
    };
  }
  if (version.minor > supported.minor) {
    return {
      ruleCode: 'schema.unsupported-minor-version',
      problem: `schema version ${declared} is newer than this validator (supports up to ${supportedText}); update the validator.`,
      expected: `≤ ${supportedText}`,
      actual: declared,
    };
  }
  return undefined;
}
