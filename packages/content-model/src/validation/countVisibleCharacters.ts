const graphemeSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

export function splitIntoVisibleCharacters(text: string): string[] {
  return Array.from(graphemeSegmenter.segment(text.normalize('NFC')), ({ segment }) => segment);
}

export function countVisibleCharacters(text: string): number {
  return splitIntoVisibleCharacters(text).length;
}

export function isBlankText(text: string): boolean {
  return text.trim().length === 0;
}
