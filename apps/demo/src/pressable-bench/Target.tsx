import { useLayoutEffect, useRef, type ReactNode, type Ref } from 'react';
import { View, type ViewProps, type ViewRef } from 'nitro-ui-renderer';
import { Pressable as NativeKitPressable } from '../lib/ui/pressable';
import { Pressable as JsKitPressable } from './js-pressable';
import type { Impl, Session } from './session';

export interface TargetProps {
  /** The name of the target in the layout and in the events. */
  name: string;
  impl: Impl;
  session: Session;
  /** Attached to the events of this target. */
  tag?: number;
  disabled?: boolean;
  pressOpacity?: number;
  /** Called after the event is recorded. */
  onPress?: () => void;
  layout?: ViewProps['layout'];
  style?: ViewProps['style'];
  children?: ReactNode;
}

/**
 * A kit Pressable under test: the old JavaScript one (`js`) or the current one, built on
 * `nitro-ui-pressable` (`native`). It records `onPressedChange` and `onPress` in the session, and
 * holds a probe: a view that fills it and gives its frame on screen, scale included.
 */
export function Target({
  name,
  impl,
  session,
  tag,
  disabled,
  pressOpacity,
  onPress,
  layout,
  style,
  children,
}: TargetProps) {
  const probe = useRef<ViewRef>(null);
  useLayoutEffect(
    () => session.register(name, () => probe.current),
    [session, name],
  );
  const Pressable = impl === 'js' ? JsKitPressable : NativeKitPressable;
  return (
    <Pressable
      layout={layout}
      style={style}
      disabled={disabled}
      pressOpacity={pressOpacity}
      onPressedChange={(pressed) => session.pressedChange(name, pressed, tag)}
      onPress={() => {
        session.press(name, tag);
        onPress?.();
      }}
    >
      <Probe ref={probe} />
      {children}
    </Pressable>
  );
}

/** A view that fills its parent and takes no touch. */
function Probe({ ref }: { ref: Ref<ViewRef> }) {
  return (
    <View
      ref={ref}
      isUserInteractionEnabled={false}
      layout={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
    />
  );
}

export interface MarkerProps {
  name: string;
  session: Session;
  layout?: ViewProps['layout'];
  style?: ViewProps['style'];
  children?: ReactNode;
}

/** A view whose frame is printed as a target, for a gesture that starts on it. */
export function Marker({
  name,
  session,
  layout,
  style,
  children,
}: MarkerProps) {
  const view = useRef<ViewRef>(null);
  useLayoutEffect(
    () => session.register(name, () => view.current),
    [session, name],
  );
  return (
    <View ref={view} layout={layout} style={style}>
      {children}
    </View>
  );
}
