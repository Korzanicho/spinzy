import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { parseContentSetJson } from '../src/validation/parseContentSetJson.ts';
import { validateContentSet } from '../src/validation/validateContentSet.ts';
import type { ValidationMode, ValidationReport } from '../src/validation/validationReport.ts';
import { packageRoot } from './testSupport.ts';

/** Reads a package file as bytes and validates it the way the CLI does. */
export function validatePackageFile(
  relativePath: string,
  mode: ValidationMode = 'authoring',
): ValidationReport {
  const parsed = parseContentSetJson(readFileSync(join(packageRoot, relativePath)), { mode });
  return parsed.isParsed ? validateContentSet(parsed.document, { mode }) : parsed.report;
}
