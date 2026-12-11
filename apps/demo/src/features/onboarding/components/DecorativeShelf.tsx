import { Text, View } from 'nitro-ui-renderer';
import { Shelf } from '../../../components/atoms/Shelf';
import {
  bookColors,
  covers,
  sizes,
  spacing,
  type BookColorName,
} from '../../../lib/theme/theme';

/** A decorative book: a title on a book color. Static illustration, not an API result. */
interface DecorativeBook {
  title: string;
  color: BookColorName;
}

/** The two rows of the mockup, left to right. */
const shelves: readonly (readonly DecorativeBook[])[] = [
  [
    { title: 'Dune', color: 'orange' },
    { title: 'The Little Prince', color: 'blue' },
    { title: 'Beloved', color: 'plum' },
    { title: '1984', color: 'red' },
  ],
  [
    { title: 'Jane Eyre', color: 'pink' },
    { title: 'The Name of the Rose', color: 'wine' },
    { title: 'Foundation', color: 'navy' },
    { title: 'The Stranger', color: 'yellow' },
    { title: 'The Hobbit', color: 'green' },
  ],
];

/** Size, padding and title typography of a tile. */
const tile = covers.medium;

/**
 * The static rows of typographic covers on a shelf bar, on Onboarding. Each tile has its title at
 * the top left and rounded top corners. The second row is offset to the left by half a tile. The
 * screen edges clip both rows. Not pressable.
 */
export function DecorativeShelf() {
  return (
    <View
      layout={{ alignSelf: 'stretch', gap: spacing.lg, overflow: 'hidden' }}
      isUserInteractionEnabled={false}
    >
      {shelves.map((books, index) => {
        const offset = index % 2 === 1;
        return (
          <View key={index} layout={{ alignSelf: 'stretch' }}>
            <View
              layout={{
                flexDirection: 'row',
                gap: spacing.md,
                paddingLeft: offset ? 0 : spacing.screen,
                marginLeft: offset ? -tile.width / 2 : 0,
              }}
            >
              {books.map((book) => (
                <Tile key={book.title} book={book} />
              ))}
            </View>
            {/* The right end, and the left end of an offset row, run past the screen edge. */}
            <Shelf
              layout={{
                marginLeft: offset ? -sizes.shelf : spacing.lg,
                marginRight: -sizes.shelf,
              }}
            />
          </View>
        );
      })}
    </View>
  );
}

function Tile({ book }: { book: DecorativeBook }) {
  const color = bookColors[book.color];
  return (
    <View
      layout={{
        width: tile.width,
        height: tile.height,
        flexShrink: 0,
        padding: tile.padding,
        overflow: 'hidden',
      }}
      style={{
        background: color.background,
        cornerRadius: covers.radius,
        maskedCorners: ['topLeft', 'topRight'],
        cornerCurve: 'continuous',
      }}
    >
      <Text
        fontSize={tile.title.fontSize}
        lineHeight={tile.title.lineHeight}
        fontWeight={tile.title.fontWeight}
        color={color.text}
        numberOfLines={4}
        ellipsizeMode="tail"
      >
        {book.title}
      </Text>
    </View>
  );
}
