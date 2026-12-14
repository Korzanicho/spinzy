import { contrastRatio } from '../../src/theme/colorContrast';

describe('contrastRatio', () => {
  it('returns 21 for black on white', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
  });

  it('returns 1 for identical colors', () => {
    expect(contrastRatio('#5265e0', '#5265e0')).toBeCloseTo(1, 5);
  });

  it('does not depend on argument order', () => {
    expect(contrastRatio('#f477b1', '#171423')).toBeCloseTo(
      contrastRatio('#171423', '#f477b1'),
      10,
    );
  });

  it('accepts 3-digit hex colors as their 6-digit equivalent', () => {
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(contrastRatio('#ffffff', '#000000'), 10);
  });

  it('matches the WCAG reference value for a mid-grey', () => {
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
});
