import { useRef, useState, type ReactNode } from 'react';
import { useSafeAreaInsets, View } from 'nitro-ui-renderer';
import { Layer, type LayerRef } from 'nitro-ui-layer';
import { useNavigation } from 'nitro-ui-navigation';
import {
  AppBar,
  AppBarActions,
  AppBarBackButton,
  AppBarTitle,
} from '../lib/ui/app-bar';
import { Button, ButtonText } from '../lib/ui/button';
import {
  Dialog,
  DialogActions,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogTitle,
  useDialog,
  type DialogRef,
} from '../lib/ui/dialog';
import { IconButton } from '../lib/ui/icon-button';
import { Input } from '../lib/ui/input';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from '../lib/ui/item';
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuItemIcon,
  MenuItemText,
  MenuSeparator,
  MenuTrigger,
} from '../lib/ui/menu';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Result } from '../components/atoms/Result';
import { usePressLog, type PressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import { sizes, spacing, useTheme } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

/** How many plain items the playground menu has after the three of the kit example. */
const extraOptions = toOptions(['0', '3', '20'] as const);
type Extra = (typeof extraOptions)[number]['value'];

/** The rows and the columns of the placement example, from the edges to the middle. */
const places = ['flex-start', 'center', 'flex-end'] as const;

const books = ['Treasure Island', 'The Secret Garden', 'Dracula'] as const;

/** A "more" button and its menu. */
function MoreMenu({ children }: { children: ReactNode }) {
  return (
    <Menu>
      <MenuTrigger>
        {(open) => <IconButton icon={icons.more} onPress={open} />}
      </MenuTrigger>
      <MenuContent>{children}</MenuContent>
    </Menu>
  );
}

/** Edit, Share and Delete, as in the menu of a list row. */
function EditItems({ log, name }: { log: PressLog; name: string }) {
  return (
    <>
      <MenuItem onPress={log.press(`Edit ${name}`)}>
        <MenuItemIcon source={icons.edit} />
        <MenuItemText>Edit</MenuItemText>
      </MenuItem>
      <MenuItem onPress={log.press(`Share ${name}`)}>
        <MenuItemIcon source={icons.share} />
        <MenuItemText>Share</MenuItemText>
      </MenuItem>
      <MenuSeparator />
      <MenuItem destructive onPress={log.press(`Delete ${name}`)}>
        <MenuItemIcon source={icons.trash} />
        <MenuItemText>Delete</MenuItemText>
      </MenuItem>
    </>
  );
}

/** A screen of its own above this one, with a menu in each corner, on each edge and in the middle. */
function PlacementScreen({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const log = usePressLog();
  return (
    <View
      layout={{
        flex: 1,
        justifyContent: 'space-between',
        paddingTop: insets.top,
        paddingRight: insets.right,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
      }}
      style={{ background: theme.background }}
    >
      {places.map((row) => (
        <View
          key={row}
          layout={{ flexDirection: 'row', justifyContent: 'space-between' }}
        >
          {places.map((column) => (
            <MoreMenu key={column}>
              <EditItems log={log} name="here" />
            </MoreMenu>
          ))}
        </View>
      ))}
      {/* Between the first two rows, so it covers no button. */}
      <View
        layout={{
          position: 'absolute',
          top: '25%',
          left: 0,
          right: 0,
          alignItems: 'center',
          gap: spacing.sm,
        }}
      >
        <Button variant="outline" size="small" onPress={onClose}>
          <ButtonText>Close</ButtonText>
        </Button>
        <Result>{log.result}</Result>
      </View>
    </View>
  );
}

/** The form of the dialog that the item "Rename" opens. */
function RenameForm({
  name,
  onRename,
}: {
  name: string;
  onRename: (name: string) => void;
}) {
  const { close } = useDialog();
  const [value, setValue] = useState(name);
  return (
    <>
      <DialogTitle>Rename the book</DialogTitle>
      <Input placeholder="Title" value={value} onChangeText={setValue} />
      <DialogActions>
        <Button variant="ghost" onPress={close}>
          <ButtonText>Cancel</ButtonText>
        </Button>
        <Button
          disabled={value.trim() === ''}
          onPress={() => {
            onRename(value.trim());
            close();
          }}
        >
          <ButtonText>Save</ButtonText>
        </Button>
      </DialogActions>
    </>
  );
}

/** The Menu screen: the parts, a menu that scrolls, the placement, and the dialogs an item opens. */
export function MenuScreen() {
  const theme = useTheme();
  const navigation = useNavigation();
  const [flags, setFlags] = useState({
    MenuItemIcon: true,
    MenuSeparator: true,
    destructive: true,
    disabled: false,
  });
  const [extra, setExtra] = useState<Extra>('0');
  const playground = usePressLog();
  const bar = usePressLog();
  const list = usePressLog();
  const beside = usePressLog();
  const edges = usePressLog();

  const placement = useRef<LayerRef>(null);
  const rename = useRef<DialogRef>(null);
  const confirm = useRef<DialogRef>(null);
  /** The title of the book, until it is deleted. */
  const [book, setBook] = useState<string | undefined>('Kidnapped');

  return (
    <DemoScreen
      title="Menu"
      description="A list of actions that opens next to the element that opens it, above the whole app."
    >
      <Playground
        result={playground.result}
        controls={
          <>
            <Control label="Parts, and props of the last item and of Share">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
            <Control label="More items: the menu scrolls when it is taller than the room">
              <SegmentedControl
                options={extraOptions}
                value={extra}
                onChange={setExtra}
              />
            </Control>
          </>
        }
      >
        <Menu>
          <MenuTrigger>
            {(open) => (
              <Button onPress={open}>
                <ButtonText>Open the menu</ButtonText>
              </Button>
            )}
          </MenuTrigger>
          <MenuContent>
            <MenuItem onPress={playground.press('Edit')}>
              {flags.MenuItemIcon && <MenuItemIcon source={icons.edit} />}
              <MenuItemText>Edit</MenuItemText>
            </MenuItem>
            <MenuItem
              disabled={flags.disabled}
              onPress={playground.press('Share')}
            >
              {flags.MenuItemIcon && <MenuItemIcon source={icons.share} />}
              <MenuItemText>Share</MenuItemText>
            </MenuItem>
            {Array.from({ length: Number(extra) }, (_, index) => (
              <MenuItem
                key={index}
                onPress={playground.press(`Item ${index + 1}`)}
              >
                <MenuItemText>{`Item ${index + 1}`}</MenuItemText>
              </MenuItem>
            ))}
            {flags.MenuSeparator && <MenuSeparator />}
            <MenuItem
              destructive={flags.destructive}
              onPress={playground.press('Delete')}
            >
              {flags.MenuItemIcon && <MenuItemIcon source={icons.trash} />}
              <MenuItemText>Delete</MenuItemText>
            </MenuItem>
          </MenuContent>
        </Menu>
      </Playground>

      <Section
        title="Placement"
        description="Under its trigger, or above it when there is no room. Aligned with the side of the trigger that fits, inside the safe area."
      >
        <Preview align="center">
          <Button variant="outline" onPress={() => placement.current?.open()}>
            <ButtonText>Open the nine places</ButtonText>
          </Button>
          <Layer ref={placement}>
            <PlacementScreen onClose={() => placement.current?.close()} />
          </Layer>
        </Preview>
      </Section>

      <Section title="In a bar" description="The last action of an AppBar.">
        <Preview flush result={bar.result}>
          <AppBar>
            <AppBarBackButton
              icon={icons.back}
              onPress={bar.press('Back button')}
            />
            <AppBarTitle>Treasure Island</AppBarTitle>
            <AppBarActions>
              <IconButton icon={icons.heart} onPress={bar.press('Favorite')} />
              <MoreMenu>
                <EditItems log={bar} name="Treasure Island" />
              </MoreMenu>
            </AppBarActions>
          </AppBar>
        </Preview>
      </Section>

      <Section
        title="In a list"
        description="One menu per row, in ItemActions. Scroll the list and open each one."
      >
        <ItemGroup>
          {books.map((book) => (
            <Item key={book} onPress={list.press(`Row ${book}`)}>
              <ItemContent>
                <ItemTitle>{book}</ItemTitle>
              </ItemContent>
              <ItemActions>
                <MoreMenu>
                  <EditItems log={list} name={book} />
                </MoreMenu>
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
        <Result>{list.result}</Result>
      </Section>

      <Section
        title="Press beside"
        description="With the menu open, a first press on the button only closes the menu. The second one presses the button."
      >
        <Preview align="start" result={beside.result}>
          <Button variant="ghost" onPress={beside.press('Button behind')}>
            <ButtonText>Press me behind the menu</ButtonText>
          </Button>
          <MoreMenu>
            <EditItems log={beside} name="here" />
          </MoreMenu>
        </Preview>
      </Section>

      <Section
        title="Opens a dialog"
        description="onPress runs once the menu has left the screen: an item can open a Dialog, or leave the screen."
      >
        <Preview align="center" result={book ?? 'The book is deleted.'}>
          <MoreMenu>
            <MenuItem onPress={() => rename.current?.open()}>
              <MenuItemIcon source={icons.edit} />
              <MenuItemText>Rename: opens a form</MenuItemText>
            </MenuItem>
            <MenuItem destructive onPress={() => confirm.current?.open()}>
              <MenuItemIcon source={icons.trash} />
              <MenuItemText>Delete: asks first</MenuItemText>
            </MenuItem>
            <MenuSeparator />
            <MenuItem onPress={() => navigation.goBack()}>
              <MenuItemText>Back: leaves the screen</MenuItemText>
            </MenuItem>
          </MoreMenu>
          <Dialog ref={rename}>
            <DialogBackdrop />
            <DialogContent>
              <RenameForm name={book ?? ''} onRename={setBook} />
            </DialogContent>
          </Dialog>
          <Dialog ref={confirm}>
            <DialogBackdrop />
            <DialogContent>
              <DialogTitle>Delete this book?</DialogTitle>
              <DialogDescription>Its notes are deleted too.</DialogDescription>
              <DialogActions>
                <Button
                  variant="ghost"
                  onPress={() => confirm.current?.close()}
                >
                  <ButtonText>Cancel</ButtonText>
                </Button>
                <Button
                  color="destructive"
                  onPress={() => {
                    setBook(undefined);
                    confirm.current?.close();
                  }}
                >
                  <ButtonText>Delete</ButtonText>
                </Button>
              </DialogActions>
            </DialogContent>
          </Dialog>
        </Preview>
      </Section>

      <Section title="Edge cases">
        <Control label="A long label wraps, and layout.width sets the width">
          <Preview align="center" result={edges.result}>
            <Menu>
              <MenuTrigger>
                {(open) => (
                  <Button variant="outline" onPress={open}>
                    <ButtonText>Wide menu</ButtonText>
                  </Button>
                )}
              </MenuTrigger>
              <MenuContent layout={{ width: sizes.hitTarget * 6 }}>
                <MenuItem onPress={edges.press('Long item')}>
                  <MenuItemIcon source={icons.heart} />
                  <MenuItemText>
                    Add to the favorites of every device
                  </MenuItemText>
                </MenuItem>
                <MenuItem onPress={edges.press('Trailing icon')}>
                  <MenuItemText>Icon at the end</MenuItemText>
                  <MenuItemIcon source={icons.chevronForward} />
                </MenuItem>
              </MenuContent>
            </Menu>
          </Preview>
        </Control>
        <Control label="MenuItem with a style: background, then opacity on a disabled one. Pressed and disabled still show.">
          <Preview align="center" result={edges.result}>
            <Menu>
              <MenuTrigger>
                {(open) => (
                  <Button variant="outline" onPress={open}>
                    <ButtonText>Styled items</ButtonText>
                  </Button>
                )}
              </MenuTrigger>
              <MenuContent>
                <MenuItem
                  style={{ background: theme.background }}
                  onPress={edges.press('Styled item')}
                >
                  <MenuItemText>With a background</MenuItemText>
                </MenuItem>
                <MenuItem
                  disabled
                  style={{ opacity: 1 }}
                  onPress={edges.press('Disabled item')}
                >
                  <MenuItemText>Disabled</MenuItemText>
                </MenuItem>
              </MenuContent>
            </Menu>
          </Preview>
        </Control>
        <Control label="A row that opens its menu: the menu is at its start, as wide as usual">
          <Menu>
            <MenuTrigger>
              {(open) => (
                <ItemGroup>
                  <Item onPress={open}>
                    <ItemContent>
                      <ItemTitle>The whole row is the trigger</ItemTitle>
                      <ItemDescription>Press it</ItemDescription>
                    </ItemContent>
                  </Item>
                </ItemGroup>
              )}
            </MenuTrigger>
            <MenuContent>
              <EditItems log={edges} name="the row" />
            </MenuContent>
          </Menu>
        </Control>
      </Section>
    </DemoScreen>
  );
}
