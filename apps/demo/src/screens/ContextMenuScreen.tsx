import { useRef, useState } from 'react';
import {
  Image,
  ScrollView,
  ScrollViewContent,
  useSafeAreaInsets,
  View,
} from 'nitro-ui-renderer';
import { Layer, type LayerRef } from 'nitro-ui-layer';
import { Button, ButtonText } from '../lib/ui/button';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger,
  type ContextMenuTriggerProps,
} from '../lib/ui/context-menu';
import {
  Dialog,
  DialogActions,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogTitle,
  type DialogRef,
} from '../lib/ui/dialog';
import { Icon } from '../lib/ui/icon';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '../lib/ui/item';
import {
  MenuItem,
  MenuItemIcon,
  MenuItemText,
  MenuSeparator,
} from '../lib/ui/menu';
import { Pressable } from '../lib/ui/pressable';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { Switch } from '../lib/ui/switch';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Result } from '../components/atoms/Result';
import { usePressLog, type PressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';
import secretGarden from '../assets/images/secret-garden.jpg';
import treasureIsland from '../assets/images/treasure-island.jpg';
import { radius, sizes, spacing, useTheme } from '../lib/theme/theme';
import { toOptions } from '../utils/options';

/** The three values of `preview`: a copy of the element, another element, nothing. */
const previewOptions = toOptions(['true', 'node', 'false'] as const);
type PreviewValue = (typeof previewOptions)[number]['value'];

/** How many plain items the playground menu has after the three of the kit example. */
const extraOptions = toOptions(['0', '3', '20'] as const);
type Extra = (typeof extraOptions)[number]['value'];

/** The rows and the columns of the placement example, from the edges to the middle. */
const places = ['flex-start', 'center', 'flex-end'] as const;

const books = [
  'Treasure Island',
  'The Secret Garden',
  'Dracula',
  'Kidnapped',
  'Jane Eyre',
  'Persuasion',
  'Emma',
  'The Time Machine',
  'Frankenstein',
  'Middlemarch',
  'Walden',
  'The Jungle Book',
] as const;

const longText = Array.from(
  { length: 24 },
  (_, index) =>
    `${index + 1}. The sea was calm that morning, and the island was in sight before noon.`,
).join('\n');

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

/** The cover of a book, and a larger one for the preview. */
function Cover({ large = false }: { large?: boolean }) {
  const width = sizes.hitTarget * (large ? 5 : 2);
  return (
    <View
      layout={{ width, height: width * 1.5, overflow: 'hidden' }}
      style={{ cornerRadius: radius.sm, cornerCurve: 'continuous' }}
    >
      <Image
        image={large ? secretGarden : treasureIsland}
        resizeMode="cover"
        layout={{ width: '100%', height: '100%' }}
      />
    </View>
  );
}

/** A cover with a press and a long press of its own. */
function CoverMenu({
  log,
  name,
  ...props
}: { log: PressLog; name: string } & Pick<
  ContextMenuTriggerProps,
  'preview' | 'onOpen'
>) {
  return (
    <ContextMenu>
      <ContextMenuTrigger {...props}>
        {(open) => (
          <Pressable onPress={log.press(name)} onLongPress={open}>
            <Cover />
          </Pressable>
        )}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <EditItems log={log} name={name} />
      </ContextMenuContent>
    </ContextMenu>
  );
}

/** A list row with a press and a long press. */
function BookRow({ log, title }: { log: PressLog; title: string }) {
  return (
    <ContextMenu>
      <ContextMenuTrigger>
        {(open) => (
          <Item onPress={log.press(`Row ${title}`)} onLongPress={open}>
            <ItemContent>
              <ItemTitle>{title}</ItemTitle>
              <ItemDescription>Press, or hold</ItemDescription>
            </ItemContent>
          </Item>
        )}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <EditItems log={log} name={title} />
      </ContextMenuContent>
    </ContextMenu>
  );
}

/** A screen of its own above this one, with an element in each corner, on each edge and in the middle. */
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
            <ContextMenu key={column}>
              <ContextMenuTrigger>
                {(open) => (
                  <Pressable
                    onPress={log.press('Tile')}
                    onLongPress={open}
                    layout={{ padding: spacing.lg }}
                    style={{
                      background: theme.muted,
                      cornerRadius: radius.md,
                      cornerCurve: 'continuous',
                    }}
                  >
                    <Text variant="strong">Hold</Text>
                  </Pressable>
                )}
              </ContextMenuTrigger>
              <ContextMenuContent>
                <EditItems log={log} name="here" />
              </ContextMenuContent>
            </ContextMenu>
          ))}
        </View>
      ))}
      {/* Between the first two rows, so it covers no tile. */}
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
        <Button variant="contained" size="small" onPress={onClose}>
          <ButtonText>Close</ButtonText>
        </Button>
        <Result>{log.result}</Result>
      </View>
    </View>
  );
}

/**
 * A list with no bar, from the top to the bottom of the window: its rows go under the status bar,
 * and one of them is taller than the screen.
 */
function ListScreen({ onClose }: { onClose: () => void }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const log = usePressLog();
  return (
    <View layout={{ flex: 1 }} style={{ background: theme.background }}>
      <ScrollView layout={{ flex: 1 }} contentInsetAdjustmentBehavior="never">
        <ScrollViewContent
          layout={{
            paddingTop: insets.top,
            paddingBottom: insets.bottom + sizes.hitTarget * 2,
          }}
        >
          {books.map((title) => (
            <BookRow key={title} log={log} title={title} />
          ))}
          <ContextMenu>
            <ContextMenuTrigger>
              {(open) => (
                <Item onPress={log.press('Tall row')} onLongPress={open}>
                  <ItemContent>
                    <ItemTitle>A row taller than the screen</ItemTitle>
                    <ItemDescription>{longText}</ItemDescription>
                  </ItemContent>
                </Item>
              )}
            </ContextMenuTrigger>
            <ContextMenuContent>
              <EditItems log={log} name="the tall row" />
            </ContextMenuContent>
          </ContextMenu>
          {books.map((title) => (
            <BookRow key={title} log={log} title={`${title}, volume 2`} />
          ))}
        </ScrollViewContent>
      </ScrollView>
      <View
        layout={{
          position: 'absolute',
          bottom: insets.bottom,
          left: 0,
          right: 0,
          alignItems: 'center',
          gap: spacing.xs,
          paddingVertical: spacing.sm,
        }}
        style={{ background: theme.background }}
      >
        <Result>{log.result}</Result>
        <Button variant="contained" size="small" onPress={onClose}>
          <ButtonText>Close</ButtonText>
        </Button>
      </View>
    </View>
  );
}

/** The ContextMenu screen: each preview, a list, the edges of the screen, and what an item can open. */
export function ContextMenuScreen() {
  const theme = useTheme();
  const [preview, setPreview] = useState<PreviewValue>('true');
  const [extra, setExtra] = useState<Extra>('0');
  const playground = usePressLog();
  const own = usePressLog();
  const [openCount, setOpenCount] = useState(0);
  const list = usePressLog();
  const longOnly = usePressLog();
  const edges = usePressLog();
  const [isOn, setIsOn] = useState(true);

  const placement = useRef<LayerRef>(null);
  const fullList = useRef<LayerRef>(null);
  const confirm = useRef<DialogRef>(null);
  /** The title of the book, until it is deleted. */
  const [book, setBook] = useState<string | undefined>('Kidnapped');

  return (
    <DemoScreen
      title="ContextMenu"
      description="A menu that opens with a long press on an element, lifted above the dimmed screen. A press on the element keeps its own action."
    >
      <Playground
        result={playground.result}
        controls={
          <>
            <Control label="preview: a copy of the element, another element in its place, or nothing lifted">
              <SegmentedControl
                options={previewOptions}
                value={preview}
                onChange={setPreview}
              />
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
        <ContextMenu>
          <ContextMenuTrigger
            preview={preview === 'node' ? <Cover large /> : preview === 'true'}
          >
            {(open) => (
              <Pressable onPress={playground.press('Cover')} onLongPress={open}>
                <Cover />
              </Pressable>
            )}
          </ContextMenuTrigger>
          <ContextMenuContent>
            <EditItems log={playground} name="the cover" />
            {Array.from({ length: Number(extra) }, (_, index) => (
              <MenuItem
                key={index}
                onPress={playground.press(`Item ${index + 1}`)}
              >
                <MenuItemText>{`Item ${index + 1}`}</MenuItemText>
              </MenuItem>
            ))}
          </ContextMenuContent>
        </ContextMenu>
      </Playground>

      <Section
        title="Press and long press"
        description="A tap calls the onPress of the element. A hold only opens the menu, and calls onOpen."
      >
        <Preview align="center" result={`${own.result} onOpen: ${openCount}.`}>
          <CoverMenu
            log={own}
            name="Cover"
            onOpen={() => setOpenCount((count) => count + 1)}
          />
        </Preview>
      </Section>

      <Section
        title="In a list"
        description="Hold a row, then move the finger: the list must not scroll behind the menu."
      >
        <ItemGroup>
          {books.map((title) => (
            <BookRow key={title} log={list} title={title} />
          ))}
        </ItemGroup>
        <Result>{list.result}</Result>
      </Section>

      <Section
        title="Placement"
        description="Under the element, or above it when there is no room. When there is none on both sides, the preview moves."
      >
        <Preview align="center">
          <Button variant="contained" onPress={() => placement.current?.open()}>
            <ButtonText>Open the nine places</ButtonText>
          </Button>
          <Button variant="contained" onPress={() => fullList.current?.open()}>
            <ButtonText>Open the full screen list</ButtonText>
          </Button>
          <Layer ref={placement}>
            <PlacementScreen onClose={() => placement.current?.close()} />
          </Layer>
          <Layer ref={fullList}>
            <ListScreen onClose={() => fullList.current?.close()} />
          </Layer>
        </Preview>
      </Section>

      <Section
        title="Opens a dialog"
        description="onPress of an item runs once the menu has left the screen: an item can open a Dialog."
      >
        <ContextMenu>
          <ContextMenuTrigger>
            {(open) => (
              <ItemGroup>
                <Item onLongPress={open}>
                  <ItemContent>
                    <ItemTitle>{book ?? 'The book is deleted'}</ItemTitle>
                    <ItemDescription>Hold, then Delete</ItemDescription>
                  </ItemContent>
                </Item>
              </ItemGroup>
            )}
          </ContextMenuTrigger>
          <ContextMenuContent>
            <MenuItem onPress={() => setBook('Kidnapped')}>
              <MenuItemText>Put it back</MenuItemText>
            </MenuItem>
            <MenuItem destructive onPress={() => confirm.current?.open()}>
              <MenuItemIcon source={icons.trash} />
              <MenuItemText>Delete: asks first</MenuItemText>
            </MenuItem>
          </ContextMenuContent>
        </ContextMenu>
        <Dialog ref={confirm}>
          <DialogBackdrop />
          <DialogContent>
            <DialogTitle>Delete this book?</DialogTitle>
            <DialogDescription>Its notes are deleted too.</DialogDescription>
            <DialogActions>
              <Button variant="ghost" onPress={() => confirm.current?.close()}>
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
      </Section>

      <Section title="Long press alone">
        <Control label="An Item with onLongPress and no onPress, after delayLongPress={1000}. A tap does nothing.">
          <ItemGroup>
            <Item
              onLongPress={longOnly.press('onLongPress')}
              delayLongPress={1000}
            >
              <ItemContent>
                <ItemTitle>Hold me for a second</ItemTitle>
              </ItemContent>
            </Item>
          </ItemGroup>
          <Result>{longOnly.result}</Result>
        </Control>
      </Section>

      <Section title="Edge cases">
        <Control label="A small element at the end of its row: layout on ContextMenuTrigger">
          <Preview result={edges.result}>
            <ContextMenu>
              <ContextMenuTrigger layout={{ alignSelf: 'flex-end' }}>
                {(open) => (
                  <Pressable
                    onPress={edges.press('Message')}
                    onLongPress={open}
                    layout={{
                      paddingHorizontal: spacing.lg,
                      paddingVertical: spacing.sm,
                    }}
                    style={{
                      background: theme.accent,
                      cornerRadius: radius.md,
                      cornerCurve: 'continuous',
                    }}
                  >
                    <Text color="onAccent">See you at the library</Text>
                  </Pressable>
                )}
              </ContextMenuTrigger>
              <ContextMenuContent>
                <EditItems log={edges} name="the message" />
              </ContextMenuContent>
            </ContextMenu>
          </Preview>
        </Control>
        <Control label="style on ContextMenuTrigger: the background and the corners of the preview">
          <ContextMenu>
            <ContextMenuTrigger
              style={{ background: theme.surface, cornerRadius: radius.lg }}
            >
              {(open) => (
                <Item onPress={edges.press('Surface row')} onLongPress={open}>
                  <ItemMedia variant="icon">
                    <Icon source={icons.star} />
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>On surface</ItemTitle>
                    <ItemDescription>radius.lg corners</ItemDescription>
                  </ItemContent>
                </Item>
              )}
            </ContextMenuTrigger>
            <ContextMenuContent>
              <EditItems log={edges} name="the surface row" />
            </ContextMenuContent>
          </ContextMenu>
        </Control>
        <Control label="A control inside the element: it takes its own press, and the one of the preview takes none">
          <ItemGroup>
            <ContextMenu>
              <ContextMenuTrigger>
                {(open) => (
                  <Item onLongPress={open}>
                    <ItemContent>
                      <ItemTitle>Download the new books</ItemTitle>
                    </ItemContent>
                    <ItemActions>
                      <Switch value={isOn} onChange={setIsOn} />
                    </ItemActions>
                  </Item>
                )}
              </ContextMenuTrigger>
              <ContextMenuContent>
                <EditItems log={edges} name="the setting" />
              </ContextMenuContent>
            </ContextMenu>
          </ItemGroup>
        </Control>
      </Section>
    </DemoScreen>
  );
}
