import { act, renderHook } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from '../../src/accessibility/useReducedMotion';

type ReduceMotionListener = (isReduceMotionEnabled: boolean) => void;

describe('useReducedMotion', () => {
  let reduceMotionListener: ReduceMotionListener | undefined;
  const removeListener = jest.fn();

  beforeEach(() => {
    reduceMotionListener = undefined;
    removeListener.mockClear();
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((eventName, listener) => {
      if (eventName === 'reduceMotionChanged') {
        reduceMotionListener = listener as ReduceMotionListener;
      }
      return { remove: removeListener } as unknown as ReturnType<
        typeof AccessibilityInfo.addEventListener
      >;
    });
  });

  it('reports the current system setting', async () => {
    const { result } = await renderHook(useReducedMotion);
    expect(result.current).toBe(true);
  });

  it('follows changes of the system setting', async () => {
    const { result } = await renderHook(useReducedMotion);
    await act(() => reduceMotionListener?.(false));
    expect(result.current).toBe(false);
  });

  it('stops listening when unmounted', async () => {
    const { unmount } = await renderHook(useReducedMotion);
    await unmount();
    expect(removeListener).toHaveBeenCalledTimes(1);
  });
});
