let graphemeSegmenter: Intl.Segmenter | undefined;

function findGraphemeSegmenter(): Intl.Segmenter | undefined {
  // Hermes does not guarantee Intl.Segmenter; code points are the fallback (research R2 of 003).
  if (typeof Intl.Segmenter !== 'function') return undefined;
  graphemeSegmenter ??= new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  return graphemeSegmenter;
}

export function splitIntoVisibleCharacters(text: string): string[] {
  const normalizedText = text.normalize('NFC');
  const segmenter = findGraphemeSegmenter();
  if (!segmenter) return Array.from(normalizedText);
  return Array.from(segmenter.segment(normalizedText), ({ segment }) => segment);
}

export function countVisibleCharacters(text: string): number {
  return splitIntoVisibleCharacters(text).length;
}

export function isBlankText(text: string): boolean {
  return text.trim().length === 0;
}
