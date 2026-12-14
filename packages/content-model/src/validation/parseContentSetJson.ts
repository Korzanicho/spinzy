import {
  IssueCollector,
  buildValidationReport,
  type ValidationMode,
  type ValidationReport,
} from './validationReport.ts';

export type ContentSetJsonParseResult =
  | { readonly isParsed: true; readonly document: unknown }
  | { readonly isParsed: false; readonly report: ValidationReport };

const BYTE_ORDER_MARK = '\uFEFF';
const utf8Decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

function lineAndColumnAt(text: string, offset: number): { line: number; column: number } {
  const before = text.slice(0, offset);
  const lines = before.split('\n');
  return { line: lines.length, column: (lines.at(-1)?.length ?? 0) + 1 };
}

function errorOffset(error: unknown, text: string): number {
  const match = /position (\d+)/.exec(error instanceof Error ? error.message : '');
  return match ? Math.min(Number(match[1]), text.length) : text.length;
}

function unreadable(problem: string, mode: ValidationMode): ContentSetJsonParseResult {
  const collector = new IssueCollector();
  collector.report('document.unreadable', { elementType: 'contentSet', fieldPath: '' }, problem, {
    expected: 'valid UTF-8 JSON',
  });
  return { isParsed: false, report: buildValidationReport(collector.issues, mode) };
}

/** Parses a content-set file; unreadable input becomes a one-issue report instead of a throw. */
export function parseContentSetJson(
  input: string | Uint8Array,
  options: { readonly mode?: ValidationMode } = {},
): ContentSetJsonParseResult {
  const mode = options.mode ?? 'authoring';
  let text: string;
  try {
    text = typeof input === 'string' ? input : utf8Decoder.decode(input);
  } catch {
    return unreadable('the file is not valid UTF-8 text; save it as UTF-8.', mode);
  }
  if (text.startsWith(BYTE_ORDER_MARK)) text = text.slice(BYTE_ORDER_MARK.length);
  try {
    return { isParsed: true, document: JSON.parse(text) };
  } catch (error) {
    const { line, column } = lineAndColumnAt(text, errorOffset(error, text));
    return unreadable(
      `the file is not valid JSON at line ${line}, column ${column}; fix the syntax (missing comma, quote or bracket?).`,
      mode,
    );
  }
}
