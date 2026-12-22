import { Select } from '@base-ui/react/select';
import { useTheme } from 'fumadocs-ui/provider/base';
import { useSyncExternalStore, type ComponentProps } from 'react';

const themes = [
  { value: 'system', label: 'System' },
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
];

const noop = () => () => {};

function Path({ d, ...props }: ComponentProps<'svg'> & { d: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d={d} />
    </svg>
  );
}

/**
 * The theme switch of the layouts: a select with System, Dark and Light.
 * The stored theme is only known in the browser, so the server renders System.
 */
export function ThemeSelect({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  return (
    <Select.Root
      items={themes}
      value={mounted ? (theme ?? 'system') : 'system'}
      onValueChange={(value) => setTheme(value as string)}
    >
      <Select.Trigger
        aria-label="Theme"
        data-theme-toggle=""
        className={`bg-fd-card hover:bg-fd-accent data-popup-open:bg-fd-accent inline-flex h-8 items-center gap-2 rounded-md border px-2.5 text-sm text-fd-muted-foreground transition-colors hover:text-fd-accent-foreground data-popup-open:text-fd-accent-foreground ${className ?? ''}`}
      >
        <Select.Value />
        <Select.Icon>
          <Path d="m4 6 4 4 4-4" className="size-3.5" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          className="z-50 outline-hidden"
          align="end"
          sideOffset={6}
          alignItemWithTrigger={false}
        >
          <Select.Popup className="bg-fd-popover min-w-32 origin-(--transform-origin) rounded-md border p-1 text-sm text-fd-popover-foreground shadow-lg outline-hidden transition-[scale,opacity] duration-100 data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0 motion-reduce:transition-none">
            {themes.map(({ value, label }) => (
              <Select.Item
                key={value}
                value={value}
                className="flex cursor-default items-center justify-between gap-4 rounded-sm px-2 py-1.5 text-fd-muted-foreground outline-hidden select-none data-highlighted:bg-fd-accent data-highlighted:text-fd-accent-foreground data-selected:text-fd-foreground"
              >
                <Select.ItemText>{label}</Select.ItemText>
                <Select.ItemIndicator>
                  <Path d="m3 8.5 3.5 3.5L13 4.5" className="size-3.5" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
