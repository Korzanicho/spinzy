type HexColor = `#${string}`;

const SHORT_HEX_LENGTH = 3;
const LUMINANCE_OFFSET = 0.05;

function expandHexColor(hexColor: HexColor): string {
  const hexDigits = hexColor.slice(1);
  if (hexDigits.length !== SHORT_HEX_LENGTH) return hexDigits;
  return [...hexDigits].map((digit) => digit + digit).join('');
}

function linearizeChannel(channelValue: number): number {
  const normalizedChannel = channelValue / 255;
  return normalizedChannel <= 0.03928
    ? normalizedChannel / 12.92
    : ((normalizedChannel + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hexColor: HexColor): number {
  const hexDigits = expandHexColor(hexColor);
  const [red, green, blue] = [0, 2, 4].map((offset) =>
    linearizeChannel(parseInt(hexDigits.slice(offset, offset + 2), 16)),
  ) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastRatio(foreground: HexColor, background: HexColor): number {
  const [lighter, darker] = [relativeLuminance(foreground), relativeLuminance(background)].sort(
    (first, second) => second - first,
  ) as [number, number];
  return (lighter + LUMINANCE_OFFSET) / (darker + LUMINANCE_OFFSET);
}

export type { HexColor };
