import { useState } from 'react';

export interface PressLog {
  /** The `onPress` of a component. `label` names it in `result`. */
  press: (label: string) => () => void;
  /** Which component was pressed last, and how many presses there were. */
  result: string;
}

/** Counts the presses of the components of one example, for its `result` line. */
export function usePressLog(): PressLog {
  const [last, setLast] = useState<{ label: string; count: number } | null>(
    null,
  );
  return {
    press: (label) => () =>
      setLast((current) => ({ label, count: (current?.count ?? 0) + 1 })),
    result:
      last === null
        ? 'Nothing pressed yet.'
        : `${last.label} pressed. ${last.count} ${last.count === 1 ? 'press' : 'presses'} in this example.`,
  };
}
