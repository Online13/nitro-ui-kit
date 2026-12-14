import type { ReactNode } from 'react';
import { View } from 'nitro-ui-renderer';
import { sizes, spacing } from '../../lib/theme/theme';
import { Frame } from '../atoms/Frame';
import { Result } from '../atoms/Result';
import { Preview } from '../molecules/Preview';

/** Smallest height of the frame, so a small control has room around it. */
const minHeight = sizes.hitTarget * 3;

export interface PlaygroundProps {
  /** One instance of the component, with the props the controls set. */
  children: ReactNode;
  /** `Control`s that set the props of the component. Default: none. */
  controls?: ReactNode;
  /** How the component sits across the frame. Default: `center`. */
  align?: 'center' | 'stretch';
  /** No padding: for a component that fills its parent. The result is then under the frame. */
  flush?: boolean;
  /** Height of the frame. Default: the height of the component, and three hit targets at least. */
  height?: number;
  /** What the last press did, or the value. Default: nothing. */
  result?: string;
}

/**
 * The first block of a component screen: the component in a frame, and under the frame the
 * controls that set its props.
 */
export function Playground({
  children,
  controls,
  align = 'center',
  flush = false,
  height,
  result,
}: PlaygroundProps) {
  return (
    <View layout={{ gap: spacing.md }}>
      {flush ? (
        <Preview flush height={height} result={result}>
          {children}
        </Preview>
      ) : (
        <Frame height={height}>
          <View
            layout={{
              minHeight,
              gap: spacing.md,
              padding: spacing.lg,
              justifyContent: 'center',
              alignItems: align,
            }}
          >
            {children}
            {result !== undefined && (
              <Result textAlign={align === 'center' ? 'center' : undefined}>
                {result}
              </Result>
            )}
          </View>
        </Frame>
      )}
      {controls}
    </View>
  );
}
