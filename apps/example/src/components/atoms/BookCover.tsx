import { Image, Text, View, type ViewProps } from 'nitro-ui-renderer';
import {
  bookColors,
  coverColorNames,
  covers,
  type BookColor,
  type CoverSize,
} from '../../lib/theme/theme';
import { useBookCoverImage } from '../../services/api/hooks/useCoverImage';

export interface BookCoverProps {
  /** Picks the cover color: the same work always gets the same color. */
  workId: string;
  title: string;
  /** The Open Library cover ID. With it, the real cover is drawn over the typographic one. */
  coverId?: number;
  /** Drawn in capitals at the bottom, on `medium` and `large` only. Pass the text to show. */
  author?: string;
  /** `small` 64 × 96 (rows), `medium` 104 × 156 (carousel, Favorites), `large` 160 × 240 (Book details). Default: 'small'. */
  size?: CoverSize;
  /** Standing on a `Shelf`: only the top corners are rounded. Default: false. */
  onShelf?: boolean;
  /** Merged into the cover layout, for example `{ width: '100%', height: undefined, aspectRatio: 2 / 3 }`. */
  layout?: ViewProps['layout'];
}

/** The color of a work's typographic cover. Stable: a hash of the `workId`. */
export function coverColor(workId: string): BookColor {
  let hash = 5381;
  for (let index = 0; index < workId.length; index++) {
    hash = ((hash * 33) ^ workId.charCodeAt(index)) >>> 0;
  }
  return bookColors[coverColorNames[hash % coverColorNames.length]!];
}

/**
 * Cover of a book. The typographic cover is a colored block with the title at the top and, from
 * `medium`, the author in capitals at the bottom. With a `coverId`, the real cover loads over it:
 * the typographic cover shows while it loads, and stays when the book has no cover image.
 */
export function BookCover({
  workId,
  title,
  coverId,
  author,
  size = 'small',
  onShelf = false,
  layout,
}: BookCoverProps) {
  const style = covers[size];
  const color = coverColor(workId);
  // `M` is about 180 px wide: enough for the small cover, not for the others.
  const image = useBookCoverImage(coverId, size === 'small' ? 'M' : 'L');
  const showAuthor = author !== undefined && author !== '' && size !== 'small';
  return (
    <View
      layout={{
        width: style.width,
        height: style.height,
        padding: style.padding,
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
        ...layout,
      }}
      style={{
        background: color.background,
        cornerRadius: covers.radius,
        maskedCorners: onShelf ? ['topLeft', 'topRight'] : undefined,
        cornerCurve: 'continuous',
      }}
    >
      <Text
        fontSize={style.title.fontSize}
        lineHeight={style.title.lineHeight}
        fontWeight={style.title.fontWeight}
        color={color.text}
        numberOfLines={size === 'small' ? 5 : 4}
        ellipsizeMode="tail"
      >
        {title}
      </Text>
      {showAuthor && (
        <Text
          fontSize={style.author.fontSize}
          lineHeight={style.author.lineHeight}
          fontWeight={style.author.fontWeight}
          color={color.text}
          numberOfLines={2}
          ellipsizeMode="tail"
        >
          {author.toUpperCase()}
        </Text>
      )}
      {coverId !== undefined && (
        <Image
          image={image}
          recyclingKey={`${coverId}-${size}`}
          resizeMode="cover"
          layout={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
          }}
        />
      )}
    </View>
  );
}
