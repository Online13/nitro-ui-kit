/*
 * The session of the terminal of the landing page (src/components/home-figure.astro): an agent
 * looks at an app that has `button`, sees what `switch` would add, then adds it. Every output is
 * the one the CLI printed: when an output of the CLI changes, run the commands again and paste
 * what they print.
 */
export const session: { command: string; output: string }[] = [
  {
    command: 'npx nitro-ui-kit info',
    output: `┌  nitro-ui-kit info
│
◇  Read 1 of 1 catalog
│
◇  https://nitro-ui-kit.dev/r, the registry of the config
│  Installed: theme, pressable, icon, button, spinner
│  Not installed: base-text, title, text, icon-button, fab, chip,
│    chip-group, item, input, textarea, app-bar, skeleton, section-header,
│    card, state-view, avatar, segmented-control, field, switch, checkbox,
│    radio, divider, slider, range-slider, select, tabs, accordion,
│    use-messages, toast, snackbar, dialog, menu, context-menu,
│    bottom-sheet
│
└  Add an item with nitro-ui-kit add <item>.`,
  },
  {
    command: 'npx nitro-ui-kit add switch --dry-run',
    output: `┌  nitro-ui-kit add --dry-run
│
◇  Resolved 2 items: switch, pressable
│
●  New, add would write them:
│    src/components/ui/switch.tsx (switch)
│
●  Already up to date:
│    src/components/ui/pressable.tsx (pressable)
│
●  No npm package to install.
│
└  Nothing was written.`,
  },
  {
    command: 'npx nitro-ui-kit add switch',
    output: `┌  nitro-ui-kit add
│
◇  Resolved 2 items: switch, pressable
│
◆  Wrote 1 file:
│    src/components/ui/switch.tsx
│
●  Already up to date:
│    src/components/ui/pressable.tsx
│
└  Done.`,
  },
];
