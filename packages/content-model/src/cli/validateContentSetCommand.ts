#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { formatValidationReportAsText } from '../reporting/formatValidationReportAsText.ts';
import { parseContentSetJson } from '../validation/parseContentSetJson.ts';
import { validateContentSet } from '../validation/validateContentSet.ts';
import type { ValidationMode, ValidationReport } from '../validation/validationReport.ts';

const EXIT_VALID = 0;
const EXIT_INVALID = 1;
const EXIT_USAGE_OR_IO = 2;

const MODES = ['authoring', 'release'] as const;
const FORMATS = ['text', 'json'] as const;
type OutputFormat = (typeof FORMATS)[number];

const USAGE = `Usage: spinzy-content [validate] <file> [--mode authoring|release] [--format text|json]

Validates a Spinzy content-set JSON file.
Exit codes: 0 no errors (warnings allowed), 1 validation errors, 2 usage or file errors.`;

class UsageError extends Error {}

interface CommandOptions {
  readonly file: string;
  readonly mode: ValidationMode;
  readonly format: OutputFormat;
}

function pickOne<Value extends string>(
  value: string | undefined,
  allowed: readonly Value[],
  fallback: Value,
  option: string,
): Value {
  if (value === undefined) return fallback;
  const match = allowed.find((candidate) => candidate === value);
  if (match === undefined) throw new UsageError(`invalid value "${value}" for --${option}`);
  return match;
}

function parseCommandLine(argv: readonly string[]): CommandOptions {
  let parsed;
  try {
    parsed = parseArgs({
      args: [...argv],
      allowPositionals: true,
      strict: true,
      options: { mode: { type: 'string' }, format: { type: 'string' } },
    });
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
  const positionals =
    parsed.positionals[0] === 'validate' ? parsed.positionals.slice(1) : parsed.positionals;
  const [file, ...extra] = positionals;
  if (file === undefined || extra.length > 0)
    throw new UsageError('expected exactly one content-set file');
  return {
    file,
    mode: pickOne(parsed.values.mode, MODES, 'authoring', 'mode'),
    format: pickOne(parsed.values.format, FORMATS, 'text', 'format'),
  };
}

function validateFile(path: string, mode: ValidationMode): ValidationReport {
  const parsed = parseContentSetJson(readFileSync(path), { mode });
  return parsed.isParsed ? validateContentSet(parsed.document, { mode }) : parsed.report;
}

function run(argv: readonly string[]): number {
  let options: CommandOptions;
  try {
    options = parseCommandLine(argv);
  } catch (error) {
    process.stderr.write(`spinzy-content: ${(error as Error).message}\n${USAGE}\n`);
    return EXIT_USAGE_OR_IO;
  }
  // `npm run --workspace` changes the working directory; resolve against where npm was invoked.
  const path = resolve(process.env.INIT_CWD ?? process.cwd(), options.file);
  let report: ValidationReport;
  try {
    report = validateFile(path, options.mode);
  } catch (error) {
    const reason = (error as NodeJS.ErrnoException).code ?? (error as Error).message;
    process.stderr.write(`spinzy-content: cannot read "${options.file}" (${reason})\n`);
    return EXIT_USAGE_OR_IO;
  }
  process.stdout.write(
    options.format === 'json'
      ? `${JSON.stringify(report, null, 2)}\n`
      : formatValidationReportAsText(report),
  );
  return report.isValid ? EXIT_VALID : EXIT_INVALID;
}

process.exitCode = run(process.argv.slice(2));
