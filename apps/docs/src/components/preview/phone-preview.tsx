import {
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { asMarkdown } from 'fumadocs-core/server';
import { previewVariables, type Scheme } from './variables';

export interface PhonePreviewProps {
  /**
   * The part of the screen to show: `top` (status bar and upper half), `bottom` (lower half and
   * home indicator) or `full` (the whole screen). Default: `top`.
   */
  view?: 'top' | 'bottom' | 'full';
  /**
   * `phone` (default) draws the phone frame. `none` draws the mockup alone, centered, at full size,
   * with no phone, on the screen background that fills the card under the toolbar: for the top
   * preview of a component page. It starts in the color scheme of the site. `view` and `align` do
   * not apply to it.
   */
  frame?: 'phone' | 'none';
  /** Where the content sits in the visible part of the screen. Default: `start`, `end` for `bottom`. */
  align?: 'start' | 'center' | 'end';
  /** The mockup, drawn with the `kit-*` classes of `preview.css`. */
  children?: ReactNode;
}

const schemes: Scheme[] = ['light', 'dark'];

/** The color scheme of the site: Fumadocs sets the `dark` class on the root element. */
function subscribeToSiteScheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
  return () => observer.disconnect();
}

function siteScheme(): Scheme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

/**
 * A phone frame holding an HTML/CSS mockup of kit components, with a light / dark toggle. The
 * screen is laid out in points (393 wide, like an iPhone 15) and scaled down, so the mockup uses
 * the token values as they are. Colors and sizes come from the kit theme, as `--kit-*` variables.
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
  const [chosen, setScheme] = useState<Scheme | null>(null);
  const site = useSyncExternalStore<Scheme>(
    subscribeToSiteScheme,
    siteScheme,
    () => 'light',
  );
  // Without a phone the screen background fills the card of the site: it starts in the scheme of
  // the site.
  const scheme = chosen ?? (frame === 'none' ? site : 'light');

  return (
    <div
      className="kit-preview not-prose my-6 overflow-hidden rounded-lg border bg-fd-card"
      data-scheme={scheme}
      style={previewVariables(scheme) as CSSProperties}
    >
      <div className="flex justify-end border-b px-3 py-2">
        <div
          className="inline-flex rounded-md border p-0.5 text-xs"
          role="group"
          aria-label="Color scheme"
        >
          {schemes.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={scheme === option}
              onClick={() => setScheme(option)}
              className={
                scheme === option
                  ? 'rounded-sm bg-fd-foreground px-2.5 py-0.5 text-fd-background'
                  : 'rounded-sm px-2.5 py-0.5 text-fd-muted-foreground'
              }
            >
              {option === 'light' ? 'Light' : 'Dark'}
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
