/**
 * The name of every route. Use these constants everywhere: the navigator, the route types and
 * the navigation calls. Never write a route name as a string.
 */
export const routes = {
  HOME: 'Home',
  // Core
  PRESSABLE: 'Pressable',
  BASE_TEXT: 'BaseText',
  LAYER: 'Layer',
  // Typography
  TITLE: 'Title',
  TEXT: 'Text',
  // Actions
  BUTTON: 'Button',
  ICON_BUTTON: 'IconButton',
  FAB: 'Fab',
  FAB_GROUP: 'FabGroup',
  CHIP: 'Chip',
  // Forms
  INPUT: 'Input',
  TEXTAREA: 'Textarea',
  CHIP_GROUP: 'ChipGroup',
  SEGMENTED_CONTROL: 'SegmentedControl',
  FIELD: 'Field',
  SWITCH: 'Switch',
  CHECKBOX: 'Checkbox',
  RADIO: 'Radio',
  SELECT: 'Select',
  SLIDER: 'Slider',
  RANGE_SLIDER: 'RangeSlider',
  CALENDAR: 'Calendar',
  // Display
  ICON: 'Icon',
  AVATAR: 'Avatar',
  ITEM: 'Item',
  CARD: 'Card',
  // Layout
  APP_BAR: 'AppBar',
  SECTION_HEADER: 'SectionHeader',
  DIVIDER: 'Divider',
  TABS: 'Tabs',
  ACCORDION: 'Accordion',
  // Feedback
  SKELETON: 'Skeleton',
  SPINNER: 'Spinner',
  STATE_VIEW: 'StateView',
  TOAST: 'Toast',
  SNACKBAR: 'Snackbar',
  SNACKBAR_TABS: 'SnackbarTabs',
  // Overlays
  MENU: 'Menu',
  CONTEXT_MENU: 'ContextMenu',
  DIALOG: 'Dialog',
  BOTTOM_SHEET: 'BottomSheet',
} as const;

/** The tabs of `routes.SNACKBAR_TABS`. */
export const snackbarTabs = {
  BOOKS: 'Books',
  LISTS: 'Lists',
} as const;
