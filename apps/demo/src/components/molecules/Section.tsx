import type { ReactNode } from 'react';
import { View } from 'nitro-ui-renderer';
import { spacing } from '../../lib/theme/theme';
import { Text } from '../../lib/ui/text';
import { Title } from '../../lib/ui/title';

export interface SectionProps {
  /** What the section shows, in one to three words: `States`, `In a list`. */
  title: string;
  /** One line under the title. Default: nothing. */
  description?: string;
  /** `Preview`s, or `Control`s that label them. */
  children: ReactNode;
}

/** A section of a component screen: a title, an optional description, then its content. */
export function Section({ title, description, children }: SectionProps) {
  return (
    <View layout={{ gap: spacing.md }}>
      <View layout={{ gap: spacing.xxs }}>
        <Title>{title}</Title>
        {description !== undefined && (
          <Text variant="caption">{description}</Text>
        )}
      </View>
      {children}
    </View>
  );
}
