import { View } from 'nitro-ui-renderer';
import { Icon } from '../../../lib/ui/icon';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '../../../lib/ui/item';
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '../../../lib/ui/section-header';
import { icons } from '../../../assets/icons';
import { spacing, useTheme } from '../../../lib/theme/theme';
import type { ComponentRoute } from '../../../routes/types';
import type { CatalogSection } from '../types';

export interface CatalogListProps {
  sections: readonly CatalogSection[];
  /** Called with the route of the pressed component. */
  onOpen: (route: ComponentRoute) => void;
}

/** The sections of the catalog: a header, then one row per component. */
export function CatalogList({ sections, onOpen }: CatalogListProps) {
  const theme = useTheme();
  return (
    <View layout={{ gap: spacing.xl }}>
      {sections.map((section) => (
        <View key={section.title} layout={{ gap: spacing.sm }}>
          <SectionHeader>
            <SectionHeaderContent>
              <SectionHeaderTitle>{section.title}</SectionHeaderTitle>
            </SectionHeaderContent>
          </SectionHeader>
          <ItemGroup>
            {section.entries.map((entry) => (
              <Item key={entry.route} onPress={() => onOpen(entry.route)}>
                <ItemContent>
                  <ItemTitle>{entry.title}</ItemTitle>
                  <ItemDescription>{entry.description}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <Icon source={icons.chevronForward} color={theme.onMuted} />
                </ItemActions>
              </Item>
            ))}
          </ItemGroup>
        </View>
      ))}
    </View>
  );
}
