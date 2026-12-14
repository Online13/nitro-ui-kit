import { Text, type TextProps } from '../../lib/ui/text';

export interface ResultProps {
  /** What the last press did, or the value: `Selected: paper`. */
  children: string;
  textAlign?: TextProps['textAlign'];
}

/** The line that says what a press did, in the accent color. It is under a component that is in no `Preview`. */
export function Result({ children, textAlign }: ResultProps) {
  return (
    <Text variant="caption" color="accent" textAlign={textAlign}>
      {children}
    </Text>
  );
}
