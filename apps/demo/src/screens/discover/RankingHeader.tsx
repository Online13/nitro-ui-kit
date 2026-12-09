import { Button, ButtonText } from '../../components/ui/button';
import {
  SectionHeader,
  SectionHeaderAction,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '../../components/ui/section-header';
import { sizes, spacing, typography } from '../../theme/theme';

/**
 * The link keeps a tappable height (`sizes.hitTarget`) and centers its text in it. This moves it
 * down so its text is centered on the description line, as in the mockup.
 */
const linkOffset = (sizes.hitTarget - typography.caption.lineHeight) / 2;

export interface RankingHeaderProps {
  title: string;
  description: string;
  /** "See all": opens the full ranking. */
  onSeeAll: () => void;
}

/** Header of a Discover ranking: the title, the description and the "See all" link. */
export function RankingHeader({
  title,
  description,
  onSeeAll,
}: RankingHeaderProps) {
  return (
    <SectionHeader layout={{ paddingHorizontal: spacing.screen }}>
      <SectionHeaderContent>
        <SectionHeaderTitle numberOfLines={1}>{title}</SectionHeaderTitle>
        <SectionHeaderDescription numberOfLines={1}>
          {description}
        </SectionHeaderDescription>
      </SectionHeaderContent>
      <SectionHeaderAction style={{ translateY: linkOffset }}>
        <Button variant="link" color="accent" onPress={onSeeAll}>
          <ButtonText>See all</ButtonText>
        </Button>
      </SectionHeaderAction>
    </SectionHeader>
  );
}
