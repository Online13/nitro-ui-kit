import { useEffect, useRef } from 'react';
import {
  AnimationCurve,
  View,
  type LayoutLength,
  type ViewProps,
  type ViewRef,
} from 'nitro-ui-renderer';
import { motion, radius as radii, useTheme } from '../../theme/theme';

export interface SkeletonProps extends ViewProps {
  /** Number or `${number}%`. */
  width?: LayoutLength;
  height?: LayoutLength;
  /** Corner radius. Default: `radius.md`. */
  radius?: number;
}

/** Loading placeholder: a `muted` block whose opacity pulses. */
export function Skeleton({
  width,
  height,
  radius = radii.md,
  layout,
  style,
  ...props
}: SkeletonProps) {
  const theme = useTheme();
  const ref = useRef<ViewRef>(null);

  useEffect(() => {
    // Every `motion.pulse`, animate toward the other end: 1 to `motion.pulseOpacity` and back.
    let dimmed = false;
    const pulse = () => {
      const view = ref.current;
      if (view === null) return;
      dimmed = !dimmed;
      const opacity = dimmed ? motion.pulseOpacity : 1;
      view
        .animate(motion.pulse, AnimationCurve.EaseInOut, () => {
          view.opacity = opacity;
        })
        .startAnimation();
    };
    pulse();
    const interval = setInterval(pulse, motion.pulse * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <View
      {...props}
      ref={ref}
      layout={{ width, height, ...layout }}
      style={{
        background: theme.muted,
        cornerRadius: radius,
        cornerCurve: 'continuous',
        ...style,
      }}
    />
  );
}
