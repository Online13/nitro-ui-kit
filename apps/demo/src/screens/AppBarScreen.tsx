import { useState } from 'react';
import {
  AppBar,
  AppBarActions,
  AppBarBackButton,
  AppBarTitle,
} from '../lib/ui/app-bar';
import { IconButton } from '../lib/ui/icon-button';
import { SegmentedControl } from '../lib/ui/segmented-control';
import type { TitleSize } from '../lib/ui/title';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import { sizes, spacing, useTheme } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

const sizeOptions = toOptions<TitleSize>(['small', 'medium', 'large']);

/** The top safe area of the insetTop example, in points. */
const INSET_TOP = 24;

/** The AppBar screen: the back button, the title (centered, sizes), actions and insetTop. */
export function AppBarScreen() {
  const theme = useTheme();
  const [flags, setFlags] = useState({
    AppBarBackButton: true,
    AppBarActions: true,
    centered: false,
    insetTop: false,
  });
  const [size, setSize] = useState<TitleSize>('small');
  const playground = usePressLog();
  const long = usePressLog();

  return (
    <DemoScreen
      title="AppBar"
      description="Top bar with a back button, a title and actions. The bar of this screen is an AppBar too: its back button goes back with navigation.goBack()."
    >
      <Playground
        flush
        result={playground.result}
        controls={
          <>
            <Control
              label={`Parts, centered on AppBarTitle, and insetTop={${INSET_TOP}}: the top safe area, added as padding, with a surface background here`}
            >
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
            <Control label="size of AppBarTitle">
              <SegmentedControl
                options={sizeOptions}
                value={size}
                onChange={setSize}
              />
            </Control>
          </>
        }
      >
        <AppBar
          insetTop={flags.insetTop ? INSET_TOP : 0}
          layout={
            flags.AppBarBackButton ? undefined : { paddingLeft: spacing.screen }
          }
          style={flags.insetTop ? { background: theme.surface } : undefined}
        >
          {flags.AppBarBackButton && (
            <AppBarBackButton
              icon={icons.back}
              onPress={playground.press('Back button')}
            />
          )}
          <AppBarTitle size={size} centered={flags.centered}>
            Title
          </AppBarTitle>
          {flags.AppBarActions ? (
            <AppBarActions>
              <IconButton
                icon={icons.search}
                onPress={playground.press('Search')}
              />
              <IconButton
                icon={icons.heart}
                onPress={playground.press('Favorite')}
              />
            </AppBarActions>
          ) : (
            flags.centered &&
            flags.AppBarBackButton && (
              // As wide as the back button, so the title is in the middle of the bar.
              <AppBarActions layout={{ width: sizes.hitTarget }} />
            )
          )}
        </AppBar>
      </Playground>

      <Section title="Edge cases">
        <Control label="A long title is cut to one line">
          <Preview flush result={long.result}>
            <AppBar>
              <AppBarBackButton
                icon={icons.back}
                onPress={long.press('Back button')}
              />
              <AppBarTitle>
                A title far too long to fit in the bar of the screen
              </AppBarTitle>
              <AppBarActions>
                <IconButton
                  icon={icons.heart}
                  onPress={long.press('Favorite')}
                />
              </AppBarActions>
            </AppBar>
          </Preview>
        </Control>
        <Control label="AppBarBackButton without onPress: goes back to the list of components">
          <Preview flush>
            <AppBar>
              <AppBarBackButton icon={icons.back} />
              <AppBarTitle>Default back</AppBarTitle>
            </AppBar>
          </Preview>
        </Control>
      </Section>
    </DemoScreen>
  );
}
