import { View } from 'nitro-ui-renderer';
import { Avatar } from '../../../lib/ui/avatar';
import { Skeleton } from '../../../lib/ui/skeleton';
import { Text } from '../../../lib/ui/text';
import { Title } from '../../../lib/ui/title';
import {
  radius,
  sizes,
  spacing,
  typography,
  type TypographyVariant,
} from '../../../lib/theme/theme';
import { initialsOf } from '../utils/format';
import { useAuthorPhotoImage } from '../../../services/api/hooks/useCoverImage';

/** What the profile part of the page shows. */
export interface AuthorHeaderData {
  /** The profile is loading: the missing parts show placeholders. */
  loading: boolean;
  /** From the profile, or from the previous screen while the profile loads. */
  name?: string;
  /** The first photo of the profile. Without it, the initials show. */
  photoId?: number;
  /** "1920 – 1986", "Born 1920". */
  years?: string;
  bio?: string;
}

/** A text line placeholder: a pill as tall as the font, centered in the line height. */
function LineSkeleton({
  token,
  width,
}: {
  token: TypographyVariant;
  width: `${number}%`;
}) {
  const { fontSize, lineHeight } = typography[token];
  return (
    <View layout={{ height: lineHeight, justifyContent: 'center' }}>
      <Skeleton
        width={width}
        height={fontSize}
        radius={radius.full(fontSize)}
      />
    </View>
  );
}

/**
 * The top of the profile: the round photo, or the initials when the author has none, the name, the years and
 * the biography. While the profile loads, the name passed by the previous screen shows at once,
 * and the other parts are skeletons. Once loaded, a missing part is left out.
 */
export function AuthorHeader({
  loading,
  name,
  photoId,
  years,
  bio,
}: AuthorHeaderData) {
  const photo = useAuthorPhotoImage(photoId);
  return (
    <View
      layout={{
        flexDirection: 'column',
        alignItems: 'flex-start',
        paddingHorizontal: spacing.screen,
        paddingTop: spacing.md,
      }}
    >
      {name === undefined && loading ? (
        <Skeleton
          width={sizes.avatar}
          height={sizes.avatar}
          radius={radius.full(sizes.avatar)}
        />
      ) : (
        <Avatar
          size="large"
          source={photo}
          fallback={name === undefined ? undefined : initialsOf(name)}
        />
      )}
      <View
        layout={{
          flexDirection: 'column',
          alignSelf: 'stretch',
          gap: spacing.xs,
          marginTop: spacing.lg,
        }}
      >
        {name !== undefined ? (
          <Title size="medium">{name}</Title>
        ) : loading ? (
          <LineSkeleton token="title" width="60%" />
        ) : (
          <Title size="medium">Unknown author</Title>
        )}
        {loading ? (
          <LineSkeleton token="secondary" width="30%" />
        ) : (
          years !== undefined && <Text variant="secondary">{years}</Text>
        )}
      </View>
      {loading ? (
        <View
          layout={{
            flexDirection: 'column',
            alignSelf: 'stretch',
            marginTop: spacing.lg + spacing.xs,
          }}
        >
          <LineSkeleton token="body" width="100%" />
          <LineSkeleton token="body" width="100%" />
          <LineSkeleton token="body" width="70%" />
        </View>
      ) : (
        bio !== undefined && (
          <Text layout={{ marginTop: spacing.lg + spacing.xs }}>{bio}</Text>
        )
      )}
    </View>
  );
}
