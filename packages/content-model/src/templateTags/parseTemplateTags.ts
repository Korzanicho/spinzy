import { splitIntoVisibleCharacters } from '../validation/countVisibleCharacters.ts';

export interface ParsedTemplateTag {
  readonly name: string;
  readonly parameter?: number;
  readonly textPosition: number;
}

export interface TemplateTagSyntaxProblem {
  readonly textPosition: number;
  readonly message: string;
}

export interface TemplateTagParseResult {
  readonly tags: readonly ParsedTemplateTag[];
  readonly syntaxProblems: readonly TemplateTagSyntaxProblem[];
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

function toParsedTag(content: string, textPosition: number): ParsedTemplateTag {
  const separatorIndex = content.indexOf(':');
  if (separatorIndex === -1) return { name: content, textPosition };
  return {
    name: content.slice(0, separatorIndex),
    parameter: Number(content.slice(separatorIndex + 1)),
    textPosition,
  };
}

function findNextBrace(characters: readonly string[], fromIndex: number): number {
  for (let index = fromIndex; index < characters.length; index += 1) {
    const character = characters[index];
    if (character === '{' || character === '}') return index;
  }
  return -1;
}

export function parseTemplateTags(text: string): TemplateTagParseResult {
  const characters = splitIntoVisibleCharacters(text);
  const tags: ParsedTemplateTag[] = [];
  const syntaxProblems: TemplateTagSyntaxProblem[] = [];
  let index = findNextBrace(characters, 0);

  while (index !== -1) {
    if (characters[index] === '}') {
      syntaxProblems.push({ textPosition: index, message: 'closing "}" without an opening "{"' });
      index = findNextBrace(characters, index + 1);
      continue;
    }
    const closingIndex = findNextBrace(characters, index + 1);
    if (closingIndex === -1 || characters[closingIndex] === '{') {
      syntaxProblems.push({ textPosition: index, message: 'tag opened with "{" is never closed' });
      index = closingIndex;
      continue;
    }
    const content = characters.slice(index + 1, closingIndex).join('');
    const problem = describeTagContentProblem(content);
    if (problem) syntaxProblems.push({ textPosition: index, message: problem });
    else tags.push(toParsedTag(content, index));
    index = findNextBrace(characters, closingIndex + 1);
  }

  return { tags, syntaxProblems };
}
