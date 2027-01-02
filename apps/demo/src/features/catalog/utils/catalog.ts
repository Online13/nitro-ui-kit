import { routes } from '../../../routes/route-names';
import type { CatalogSection } from '../types';

/**
 * Every component of `packages/kit/registry.json`, in the sections and the order of the docs
 * sidebar (`apps/docs/content/docs/(components)/components/meta.json`). Core also has Layer, from
 * the npm package `nitro-ui-layer`: the components of Overlays are built on it.
 */
export const catalog: readonly CatalogSection[] = [
  {
    title: 'Core',
    entries: [
      {
        route: routes.PRESSABLE,
        title: 'Pressable',
        description: 'Press feedback and disabled state',
      },
      {
        route: routes.BASE_TEXT,
        title: 'BaseText',
        description: 'Typography tokens and theme colors',
      },
      {
        route: routes.LAYER,
        title: 'Layer',
        description: 'nitro-ui-layer: content above the whole app',
      },
    ],
  },
  {
    title: 'Typography',
    entries: [
      { route: routes.TITLE, title: 'Title', description: 'Headings' },
      { route: routes.TEXT, title: 'Text', description: 'Body text' },
    ],
  },
  {
    title: 'Actions',
    entries: [
      {
        route: routes.BUTTON,
        title: 'Button',
        description: 'Variants, colors, sizes, loading',
      },
      {
        route: routes.ICON_BUTTON,
        title: 'IconButton',
        description: 'Tappable icon',
      },
      {
        route: routes.FAB,
        title: 'Fab',
        description: 'Button that floats above the content',
      },
      {
        route: routes.FAB_GROUP,
        title: 'FabGroup',
        description: 'Fab that opens a few actions',
      },
      {
        route: routes.CHIP,
        title: 'Chip',
        description: 'Tag, filter or selectable option',
      },
    ],
  },
  {
    title: 'Forms',
    entries: [
      {
        route: routes.INPUT,
        title: 'Input',
        description: 'Text field with an error state',
      },
      {
        route: routes.TEXTAREA,
        title: 'Textarea',
        description: 'Text field of several lines',
      },
      {
        route: routes.CHIP_GROUP,
        title: 'ChipGroup',
        description: 'Single choice among chips',
      },
      {
        route: routes.SEGMENTED_CONTROL,
        title: 'SegmentedControl',
        description: 'Single choice among segments',
      },
      {
        route: routes.FIELD,
        title: 'Field',
        description: 'Label, help text and error around a control',
      },
      {
        route: routes.SWITCH,
        title: 'Switch',
        description: 'On and off control',
      },
      {
        route: routes.CHECKBOX,
        title: 'Checkbox',
        description: 'Box to check',
      },
      {
        route: routes.RADIO,
        title: 'Radio',
        description: 'One option of a single choice',
      },
      {
        route: routes.SELECT,
        title: 'Select',
        description: 'Field that opens a list of choices',
      },
      {
        route: routes.SLIDER,
        title: 'Slider',
        description: 'Number in a range, by dragging a thumb',
      },
      {
        route: routes.RANGE_SLIDER,
        title: 'RangeSlider',
        description: 'Low and high value, by dragging two thumbs',
      },
      {
        route: routes.CALENDAR,
        title: 'Calendar',
        description: 'A month to choose a day in',
      },
    ],
  },
  {
    title: 'Display',
    entries: [
      {
        route: routes.ICON,
        title: 'Icon',
        description: 'Image or SF Symbol',
      },
      {
        route: routes.AVATAR,
        title: 'Avatar',
        description: 'Round picture of a person',
      },
      { route: routes.ITEM, title: 'Item', description: 'List row' },
      { route: routes.CARD, title: 'Card', description: 'Vertical tile' },
    ],
  },
  {
    title: 'Layout',
    entries: [
      {
        route: routes.APP_BAR,
        title: 'AppBar',
        description: 'Top bar with title and actions',
      },
      {
        route: routes.SECTION_HEADER,
        title: 'SectionHeader',
        description: 'Header of a content section',
      },
      {
        route: routes.DIVIDER,
        title: 'Divider',
        description: 'Line between two blocks',
      },
      {
        route: routes.TABS,
        title: 'Tabs',
        description: 'Bar of tabs and the selected panel',
      },
      {
        route: routes.ACCORDION,
        title: 'Accordion',
        description: 'Sections that open and close',
      },
    ],
  },
  {
    title: 'Feedback',
    entries: [
      {
        route: routes.SKELETON,
        title: 'Skeleton',
        description: 'Loading placeholder',
      },
      {
        route: routes.SPINNER,
        title: 'Spinner',
        description: 'Loading indicator',
      },
      {
        route: routes.STATE_VIEW,
        title: 'StateView',
        description: 'Empty, failed or offline view',
      },
      {
        route: routes.TOAST,
        title: 'Toast',
        description: 'Short message that leaves by itself',
      },
      {
        route: routes.SNACKBAR,
        title: 'Snackbar',
        description: 'Message with an action, at the bottom',
      },
    ],
  },
  {
    title: 'Overlays',
    entries: [
      {
        route: routes.MENU,
        title: 'Menu',
        description: 'Actions next to the button that opens them',
      },
      {
        route: routes.CONTEXT_MENU,
        title: 'ContextMenu',
        description: 'Actions on an element, with a long press',
      },
      {
        route: routes.DIALOG,
        title: 'Dialog',
        description: 'Panel above the app that asks for an answer',
      },
      {
        route: routes.BOTTOM_SHEET,
        title: 'BottomSheet',
        description: 'Panel that slides up from the bottom',
      },
    ],
  },
];
