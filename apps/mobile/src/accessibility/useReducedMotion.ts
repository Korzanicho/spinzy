import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReducedMotion(): boolean {
  const [isReduceMotionEnabled, setReduceMotionEnabled] = useState(false);

  useEffect(() => {
    let isSubscribed = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((isEnabled) => {
      if (isSubscribed) setReduceMotionEnabled(isEnabled);
    });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setReduceMotionEnabled,
    );
    return () => {
      isSubscribed = false;
      subscription.remove();
    };
  }, []);

  return isReduceMotionEnabled;
}
