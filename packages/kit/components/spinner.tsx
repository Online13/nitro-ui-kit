import { useEffect, useRef } from 'react';
import {
  AnimationCurve,
  View,
  type ColorValue,
  type ViewRef,
} from 'nitro-ui-renderer';
import { motion, radius, sizes, useTheme } from '@kit/theme/theme';

export interface SpinnerProps {
  /** Width and height: the three dots fill this width, each a quarter of it. Default: `sizes.icon`. */
  size?: number;
  /** Color of the dots. Default: theme `text`. */
  color?: ColorValue;
}

/**
 * Loading indicator: three dots that pulse in turn. One dot is opaque, the two others at
 * `motion.pulseOpacity`, and the opaque one moves to the next dot every `motion.pulse / 3`.
 */
export function Spinner({ size = sizes.icon, color }: SpinnerProps) {
  const theme = useTheme();
  const dot = size / 4;
  const first = useRef<ViewRef>(null);
  const second = useRef<ViewRef>(null);
  const third = useRef<ViewRef>(null);

  useEffect(() => {
    const dots = [first, second, third];
    const step = motion.pulse / dots.length;
    let active = 0;
    const tick = () => {
      dots.forEach((dotRef, index) => {
        const view = dotRef.current;
        if (view === null) return;
        const dotOpacity = index === active ? 1 : motion.pulseOpacity;
        view
          .animate(step, AnimationCurve.EaseInOut, () => {
            view.opacity = dotOpacity;
          })
          .startAnimation();
      });
      active = (active + 1) % dots.length;
    };
    tick();
    const interval = setInterval(tick, step * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <View
      layout={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: size,
        height: size,
      }}
    >
      {[first, second, third].map((dotRef, index) => (
        <View
          key={index}
          ref={dotRef}
          layout={{ width: dot, height: dot }}
          style={{
            background: color ?? theme.text,
            cornerRadius: radius.full(dot),
          }}
        />
      ))}
    </View>
  );
}
