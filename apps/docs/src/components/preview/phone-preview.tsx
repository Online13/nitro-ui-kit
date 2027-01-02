import { useState, type ReactNode } from 'react';
import { asMarkdown } from 'fumadocs-core/server';
import { setPreviewScheme, usePreviewScheme } from '@/lib/preview-scheme';
import type { Scheme } from './variables';

export interface PhonePreviewProps {
  /**
   * The part of the screen to show: `top` (status bar and upper half), `bottom` (lower half and
   * home indicator) or `full` (the whole screen). Default: `top`.
   */
  view?: 'top' | 'bottom' | 'full';
  /**
   * `phone` (default) draws the phone frame. `none` draws the mockup alone, centered, at full size,
   * with no phone, on the screen background that fills the card under the toolbar: for the top
   * preview of a component page. `view` and `align` do not apply to it.
   */
  frame?: 'phone' | 'none';
  /** Where the content sits in the visible part of the screen. Default: `start`, `end` for `bottom`. */
  align?: 'start' | 'center' | 'end';
  /** The mockup, drawn with the `kit-*` classes of `preview.css`. */
  children?: ReactNode;
}

/**
 * The buttons of the toolbar toggle: an icon each, with the name of the scheme as its label. Their
 * look comes from the `kit-light` and `kit-dark` variants, not from the React state: the page is
 * built in light, and the right button must be marked from the first paint.
 */
const schemes: {
  value: Scheme;
  label: string;
  icon: ReactNode;
  className: string;
}[] = [
  {
    value: 'light',
    label: 'Light',
    icon: <SunIcon />,
    className:
      'kit-light:bg-fd-foreground kit-light:text-fd-background kit-dark:text-fd-muted-foreground',
  },
  {
    value: 'dark',
    label: 'Dark',
    icon: <MoonIcon />,
    className:
      'kit-dark:bg-fd-foreground kit-dark:text-fd-background kit-light:text-fd-muted-foreground',
  },
];

/**
 * A phone frame holding an HTML/CSS mockup of kit components, with a light / dark toggle (a sun
 * and a moon icon) shared by every preview of the site and, when the mockup has callouts, a button that hides and shows them. The screen is laid out in points (393 wide, like an iPhone 15) and scaled
 * down, so the mockup uses the token values as they are. Colors and sizes come from the kit theme,
 * as `--kit-*` variables, which `previewSchemeCss` sets for the chosen scheme.
 */
export function PhonePreview(props: PhonePreviewProps) {
  // The mockup has no Markdown form: the page text around it describes the component. Checked
  // before any hook, as the Markdown renderer calls the component outside React.
  if (asMarkdown()) return null;
  return <Preview {...props} />;
}

function Preview({
  view = 'top',
  align,
  frame = 'phone',
  children,
}: PhonePreviewProps) {
  const scheme = usePreviewScheme();
  const [callouts, setCallouts] = useState(true);

  return (
    <div
      className="kit-preview not-prose my-6 overflow-hidden rounded-lg border bg-fd-card"
      data-callouts={callouts ? undefined : 'off'}
    >
      <div className="flex justify-end gap-2 border-b px-3 py-2">
        {/* Shown by `preview.css` only when the mockup has callouts. */}
        <div className="kit-callouts-toggle inline-flex rounded-md border p-0.5 text-xs">
          <button
            type="button"
            aria-label="Part names"
            title="Part names"
            aria-pressed={callouts}
            onClick={() => setCallouts((shown) => !shown)}
            className={
              callouts
                ? 'rounded-sm bg-fd-foreground px-2 py-1 text-fd-background'
                : 'rounded-sm px-2 py-1 text-fd-muted-foreground'
            }
          >
            <CalloutsIcon />
          </button>
        </div>
        <div
          className="inline-flex rounded-md border p-0.5 text-xs"
          role="group"
          aria-label="Color scheme"
        >
          {schemes.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-label={option.label}
              title={option.label}
              aria-pressed={scheme === option.value}
              onClick={() => setPreviewScheme(option.value)}
              className={`rounded-sm px-2 py-1 ${option.className}`}
            >
              {option.icon}
            </button>
          ))}
        </div>
      </div>
      {frame === 'none' ? (
        <div className="kit-screen" data-frame="none">
          {children}
        </div>
      ) : (
        <div className="kit-stage" data-view={view}>
          <div className="kit-phone">
            <div className="kit-screen">
              {view !== 'bottom' && <StatusBar />}
              <div
                className="kit-viewport"
                data-view={view}
                data-align={align ?? (view === 'bottom' ? 'end' : 'start')}
              >
                {children}
              </div>
              {view !== 'top' && <div className="kit-home" aria-hidden />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** A callout: a dot on a part, a line, and the two lines of a legend. */
function CalloutsIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="4" cy="12" r="2" fill="currentColor" />
      <path d="M6 12h5" />
      <path d="M15 9h7" />
      <path d="M15 15h5" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

function StatusBar() {
  return (
    <div className="kit-status" aria-hidden>
      <span>9:41</span>
      <span className="kit-island" />
      <svg width="44" height="12" viewBox="0 0 44 12" fill="currentColor">
        <rect x="0" y="7" width="3" height="4" rx="1" />
        <rect x="4.5" y="5" width="3" height="6" rx="1" />
        <rect x="9" y="3" width="3" height="8" rx="1" />
        <rect x="13.5" y="1" width="3" height="10" rx="1" />
        <rect
          x="21"
          y="1"
          width="20"
          height="10"
          rx="3"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.4"
        />
        <rect x="23" y="3" width="14" height="6" rx="1.5" />
        <rect x="42" y="4" width="1.5" height="4" rx="0.75" opacity="0.4" />
      </svg>
    </div>
  );
}
