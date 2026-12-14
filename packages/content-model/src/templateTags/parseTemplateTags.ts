import { splitIntoVisibleCharacters } from '../validation/countVisibleCharacters.ts';

export interface TemplateTagSourceRange {
  /** UTF-16 offset of `{` in the NFC-normalized text. */
  readonly start: number;
  /** UTF-16 offset just after `}` in the NFC-normalized text. */
  readonly end: number;
}

export interface ParsedTemplateTag {
  readonly name: string;
  readonly parameter?: number;
  /** Index of the tag in visible characters (grapheme clusters). */
  readonly textPosition: number;
  readonly sourceRange: TemplateTagSourceRange;
}

export interface TemplateTagSyntaxProblem {
  readonly textPosition: number;
  readonly message: string;
}

export interface TemplateTagParseResult {
  readonly tags: readonly ParsedTemplateTag[];
  readonly syntaxProblems: readonly TemplateTagSyntaxProblem[];
  /** The NFC-normalized input that every `sourceRange` refers to. */
  readonly normalizedText: string;
}

const TAG_NAME_PATTERN = /^[a-z][a-z0-9_]*$/;
const TAG_PARAMETER_PATTERN = /^[0-9]+$/;

function describeTagContentProblem(content: string): string | undefined {
  if (content.length === 0) return 'empty tag "{}"';
  const separatorIndex = content.indexOf(':');
  const name = separatorIndex === -1 ? content : content.slice(0, separatorIndex);
  if (!TAG_NAME_PATTERN.test(name)) {
    return `malformed tag name "${name}" (use lower-case letters, digits and "_", starting with a letter)`;
  }
  if (separatorIndex !== -1 && !TAG_PARAMETER_PATTERN.test(content.slice(separatorIndex + 1))) {
    return `malformed tag parameter in "{${content}}" (use a whole number, e.g. {timer:30})`;
  }
  return undefined;
}

function findNextBrace(text: string, fromIndex: number): number {
  for (let index = fromIndex; index < text.length; index += 1) {
    const character = text[index];
    if (character === '{' || character === '}') return index;
  }
  return -1;
}

/** Converts increasing UTF-16 offsets into visible-character indexes in one forward pass. */
function createVisiblePositionLocator(text: string): (offset: number) => number {
  const graphemeEnds: number[] = [];
  let end = 0;
  for (const grapheme of splitIntoVisibleCharacters(text)) {
    end += grapheme.length;
    graphemeEnds.push(end);
  }
  let graphemeIndex = 0;
  return (offset) => {
    while ((graphemeEnds[graphemeIndex] ?? Infinity) <= offset) graphemeIndex += 1;
    return graphemeIndex;
  };
}

/**
 * Finds `{name}` / `{name:number}` tags. Braces are ASCII, so the text is scanned by code unit
 * and never depends on `Intl.Segmenter`; positions in visible characters are computed only for
 * texts that contain braces.
 */
export function parseTemplateTags(text: string): TemplateTagParseResult {
  const normalizedText = text.normalize('NFC');
  const tags: ParsedTemplateTag[] = [];
  const syntaxProblems: TemplateTagSyntaxProblem[] = [];
  let index = findNextBrace(normalizedText, 0);
  if (index === -1) return { tags, syntaxProblems, normalizedText };
  const visiblePositionOf = createVisiblePositionLocator(normalizedText);

  while (index !== -1) {
    const textPosition = visiblePositionOf(index);
    if (normalizedText[index] === '}') {
      syntaxProblems.push({ textPosition, message: 'closing "}" without an opening "{"' });
      index = findNextBrace(normalizedText, index + 1);
      continue;
    }
    const closingIndex = findNextBrace(normalizedText, index + 1);
    if (closingIndex === -1 || normalizedText[closingIndex] === '{') {
      syntaxProblems.push({ textPosition, message: 'tag opened with "{" is never closed' });
      index = closingIndex;
      continue;
    }
    const content = normalizedText.slice(index + 1, closingIndex);
    const problem = describeTagContentProblem(content);
    if (problem) {
      syntaxProblems.push({ textPosition, message: problem });
    } else {
      const sourceRange = { start: index, end: closingIndex + 1 };
      const separatorIndex = content.indexOf(':');
      tags.push(
        separatorIndex === -1
          ? { name: content, textPosition, sourceRange }
          : {
              name: content.slice(0, separatorIndex),
              parameter: Number(content.slice(separatorIndex + 1)),
              textPosition,
              sourceRange,
            },
      );
    }
    index = findNextBrace(normalizedText, closingIndex + 1);
  }

  return { tags, syntaxProblems, normalizedText };
}
