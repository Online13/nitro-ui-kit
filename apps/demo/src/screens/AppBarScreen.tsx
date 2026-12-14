import {
  AppBar,
  AppBarAction,
  AppBarBackButton,
  AppBarTitle,
} from '../lib/ui/app-bar';
import { IconButton } from '../lib/ui/icon-button';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import { Frame } from '../components/atoms/Frame';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import { sizes, spacing, useTheme } from '../lib/theme/theme';

/** The bar fills the width of its example. */
const fill = { alignItems: 'stretch' } as const;

/** The AppBar screen: the back button, the title (centered, sizes), actions and insetTop. */
export function AppBarScreen() {
  const theme = useTheme();
  const back = usePressLog();
  const centered = usePressLog();
  const actions = usePressLog();
  const long = usePressLog();
  const inset = usePressLog();

  return (
    <DemoScreen
      title="AppBar"
      description="Top bar with a back button, a title and actions. The bar of this screen is an AppBar too: its back button goes back with navigation.goBack()."
    >
      <Example
        caption="AppBarBackButton with onPress, and AppBarTitle"
        result={back.result}
        layout={fill}
      >
        <Frame>
          <AppBar>
            <AppBarBackButton
              icon={icons.back}
              onPress={back.press('Back button')}
            />
            <AppBarTitle>Title</AppBarTitle>
          </AppBar>
        </Frame>
      </Example>

      <Example
        caption="AppBarTitle centered"
        result={centered.result}
        layout={fill}
      >
        <Frame>
          <AppBar>
            <AppBarBackButton
              icon={icons.back}
              onPress={centered.press('Back button')}
            />
            <AppBarTitle centered>Centered</AppBarTitle>
            {/* As wide as the back button, so the title is in the middle of the bar. */}
            <AppBarAction layout={{ width: sizes.hitTarget }} />
          </AppBar>
        </Frame>
      </Example>

      <Example
        caption="AppBarTitle size: small (the default), medium, large"
        layout={fill}
      >
        <Frame>
          <AppBar layout={{ paddingLeft: spacing.screen }}>
            <AppBarTitle>size="small"</AppBarTitle>
          </AppBar>
        </Frame>
        <Frame>
          <AppBar layout={{ paddingLeft: spacing.screen }}>
            <AppBarTitle size="medium">size="medium"</AppBarTitle>
          </AppBar>
        </Frame>
        <Frame>
          <AppBar layout={{ paddingLeft: spacing.screen }}>
            <AppBarTitle size="large">size="large"</AppBarTitle>
          </AppBar>
        </Frame>
      </Example>

      <Example
        caption="AppBarAction: a row of IconButtons at the end"
        result={actions.result}
        layout={fill}
      >
        <Frame>
          <AppBar>
            <AppBarBackButton
              icon={icons.back}
              onPress={actions.press('Back button')}
            />
            <AppBarTitle>Book</AppBarTitle>
            <AppBarAction>
              <IconButton
                icon={icons.search}
                onPress={actions.press('Search')}
              />
              <IconButton
                icon={icons.heart}
                onPress={actions.press('Favorite')}
              />
            </AppBarAction>
          </AppBar>
        </Frame>
      </Example>

      <Example
        caption="A long title is cut to one line"
        result={long.result}
        layout={fill}
      >
        <Frame>
          <AppBar>
            <AppBarBackButton
              icon={icons.back}
              onPress={long.press('Back button')}
            />
            <AppBarTitle>
              A title far too long to fit in the bar of the screen
            </AppBarTitle>
            <AppBarAction>
              <IconButton icon={icons.heart} onPress={long.press('Favorite')} />
            </AppBarAction>
          </AppBar>
        </Frame>
      </Example>

      <Example
        caption="insetTop={24}: the top safe area, added as padding. The bar has a surface background here."
        result={inset.result}
        layout={fill}
      >
        <Frame>
          <AppBar insetTop={24} style={{ background: theme.surface }}>
            <AppBarBackButton
              icon={icons.back}
              onPress={inset.press('Back button')}
            />
            <AppBarTitle>insetTop</AppBarTitle>
          </AppBar>
        </Frame>
      </Example>

      <Example
        caption="AppBarBackButton without onPress: goes back to the list of components"
        layout={fill}
      >
        <Frame>
          <AppBar>
            <AppBarBackButton icon={icons.back} />
            <AppBarTitle>Default back</AppBarTitle>
          </AppBar>
        </Frame>
      </Example>
    </DemoScreen>
  );
}
