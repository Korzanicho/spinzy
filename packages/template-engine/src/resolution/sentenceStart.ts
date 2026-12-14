/** True when text inserted next would start a sentence: nothing but whitespace, or `.`/`!`/`?` and whitespace before it. */
export function isSentenceStart(renderedSoFar: string): boolean {
  return /^\s*$/u.test(renderedSoFar) || /[.!?]\s+$/u.test(renderedSoFar);
}

/** Upper-cases only the first code point, by the rules of the given language; caseless scripts stay unchanged. */
export function capitalizeFirstCodePoint(word: string, languageCode: string): string {
  return word.replace(/^./su, (first) => first.toLocaleUpperCase(languageCode));
}
