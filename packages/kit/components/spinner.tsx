import { useEffect, useRef } from 'react';
import {
  AnimationCurve,
  View,
  type ColorValue,
  type ViewProps,
  type ViewRef,
} from 'nitro-ui-renderer';
import { motion, radius, sizes, useTheme } from '@kit/theme/theme';

/** Steps of one turn. iOS animates a rotation the shorter way, so a step stays under 180 degrees. */
const steps = 3;

export interface SpinnerProps {
  /** Width and height of the ring. Its stroke is an eighth of it. Default: `sizes.icon`. */
  size?: number;
  /** Color of the arc. Default: theme `text`. */
  color?: ColorValue;
  /** Merged into the layout of the ring. */
  layout?: ViewProps['layout'];
}

/**
 * Loading indicator: half a ring that turns, one turn every `motion.pulse`.
 *
 * The arc is drawn with views, a ring clipped to its left half: the kit ships no image. It
 * stands in for the native activity indicator, which NitroUI does not have yet.
 */
export function Spinner({ size = sizes.icon, color, layout }: SpinnerProps) {
  const theme = useTheme();
  const arc = useRef<ViewRef>(null);

  useEffect(() => {
    const step = motion.pulse / steps;
    // The angle only grows, so that no platform turns back to reach it.
    let angle = 0;
    const tick = () => {
      const view = arc.current;
      if (view === null) return;
      angle += 360 / steps;
      const next = angle;
      view
        .animate(step, AnimationCurve.Linear, () => {
          view.setRotation(next);
        })
        .startAnimation();
    };
    tick();
    const interval = setInterval(tick, step * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <View ref={arc} layout={{ width: size, height: size, ...layout }}>
      <View layout={{ width: size / 2, height: size, overflow: 'hidden' }}>
        <View
          layout={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: size,
            height: size,
            borderWidth: size / 8,
          }}
          style={{
            borderColor: color ?? theme.text,
            cornerRadius: radius.full(size),
          }}
        />
      </View>
    </View>
  );
}
