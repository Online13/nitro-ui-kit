import { useEffect, useRef, useState } from 'react';
import { AnimationCurve, Image, View, type ViewRef } from 'nitro-ui-renderer';
import aliceInWonderland from '../../../assets/covers/alice-in-wonderland.jpg';
import anneOfGreenGables from '../../../assets/covers/anne-of-green-gables.jpg';
import dracula from '../../../assets/covers/dracula.jpg';
import houndOfTheBaskervilles from '../../../assets/covers/hound-of-the-baskervilles.jpg';
import huckleberryFinn from '../../../assets/covers/huckleberry-finn.jpg';
import jungleBook from '../../../assets/covers/jungle-book.jpg';
import peterRabbit from '../../../assets/covers/peter-rabbit.jpg';
import secretGarden from '../../../assets/covers/secret-garden.jpg';
import tomSawyer from '../../../assets/covers/tom-sawyer.jpg';
import treasureIsland from '../../../assets/covers/treasure-island.jpg';
import windInTheWillows from '../../../assets/covers/wind-in-the-willows.jpg';
import wizardOfOz from '../../../assets/covers/wizard-of-oz.jpg';
import { Shelf } from '../../../components/atoms/Shelf';
import {
  covers,
  motion,
  sizes,
  spacing,
  useTheme,
} from '../../../lib/theme/theme';

/**
 * A bundled cover image: a public domain scan, listed in `src/assets/covers/SOURCES.md`. Static
 * illustration, not an API result.
 */
type Cover = typeof dracula;

/** A cover once loaded in memory. */
type Picture = Awaited<ReturnType<Cover['loadImage']>>;

/** Where a row drifts: `left` moves its covers from right to left. */
type Direction = 'left' | 'right';

/** The two rows, each with its covers and the way it drifts. */
const shelves: readonly { covers: readonly Cover[]; direction: Direction }[] = [
  {
    covers: [
      dracula,
      peterRabbit,
      houndOfTheBaskervilles,
      jungleBook,
      wizardOfOz,
      tomSawyer,
    ],
    direction: 'left',
  },
  {
    covers: [
      treasureIsland,
      aliceInWonderland,
      windInTheWillows,
      secretGarden,
      huckleberryFinn,
      anneOfGreenGables,
    ],
    direction: 'right',
  },
];

/** Size of a cover. */
const tile = covers.medium;

/** Distance between the left edges of two neighbor covers. */
const step = tile.width + spacing.md;

/**
 * How many times a row draws its covers. One set scrolls out while the next ones fill the screen:
 * three sets cover a window twice as wide as a set.
 */
const COPIES = 3;

/**
 * Two rows of real book covers on a shelf bar, on Onboarding. The covers are bundled images. Each
 * row drifts without end, the first one from right to left and the second one from left to right.
 * The screen edges clip both rows. Not pressable.
 */
export function DecorativeShelf() {
  return (
    <View
      layout={{ alignSelf: 'stretch', gap: spacing.lg, overflow: 'hidden' }}
      isUserInteractionEnabled={false}
    >
      {shelves.map((shelf, index) => (
        <View key={index} layout={{ alignSelf: 'stretch' }}>
          <DriftingRow covers={shelf.covers} direction={shelf.direction} />
          {/* Both ends run past the screen edges. */}
          <Shelf
            layout={{ marginLeft: -sizes.shelf, marginRight: -sizes.shelf }}
          />
        </View>
      ))}
    </View>
  );
}

interface DriftingRowProps {
  covers: readonly Cover[];
  direction: Direction;
}

/**
 * A row of covers that drifts without end. It draws its covers `COPIES` times, moves by the width
 * of one set, then jumps back by that width and starts again. The jump does not show: the row
 * looks the same one set further.
 */
function DriftingRow({ covers: images, direction }: DriftingRowProps) {
  const theme = useTheme();
  const pictures = usePictures(images);
  const ref = useRef<ViewRef>(null);
  const setWidth = images.length * step;

  useEffect(() => {
    const view = ref.current;
    if (view === null) return;
    const from = direction === 'left' ? 0 : -setWidth;
    const to = direction === 'left' ? -setWidth : 0;
    const duration = setWidth / motion.shelfDrift;
    // The animator has no repeat and no end callback: a timer starts each lap.
    let animator = start();
    const interval = setInterval(() => {
      animator = start();
    }, duration * 1000);
    function start() {
      view!.setTranslation(from, 0, 0);
      const lap = view!.animate(duration, AnimationCurve.Linear, () => {
        view!.setTranslation(to, 0, 0);
      });
      lap.startAnimation();
      return lap;
    }
    return () => {
      clearInterval(interval);
      animator.stopAnimation(true);
    };
  }, [direction, setWidth]);

  return (
    <View
      ref={ref}
      layout={{
        flexDirection: 'row',
        gap: spacing.md,
        width: COPIES * setWidth,
        flexShrink: 0,
      }}
    >
      {Array.from({ length: COPIES }, (_, copy) =>
        images.map((_, index) => (
          <Image
            key={`${copy}-${index}`}
            image={pictures?.[index]}
            resizeMode="cover"
            layout={{
              width: tile.width,
              height: tile.height,
              flexShrink: 0,
            }}
            style={{
              background: theme.muted,
              cornerRadius: covers.radius,
              maskedCorners: ['topLeft', 'topRight'],
              cornerCurve: 'continuous',
            }}
          />
        )),
      )}
    </View>
  );
}

/**
 * The covers, loaded in memory. An `Image` asks its loader for the picture when its layout frame
 * enters the screen, and the drift moves the row without changing the frames: with the loaders,
 * the covers that drift in would stay empty. `undefined` while they load, or when one fails: the
 * tiles then stay plain.
 */
function usePictures(covers: readonly Cover[]): readonly Picture[] | undefined {
  const [pictures, setPictures] = useState<readonly Picture[]>();
  useEffect(() => {
    let active = true;
    Promise.all(covers.map((cover) => cover.loadImage())).then(
      (loaded) => {
        if (active) setPictures(loaded);
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [covers]);
  return pictures;
}
