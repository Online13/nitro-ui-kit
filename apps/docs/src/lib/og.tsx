import type { ReactNode } from 'react';
import { ImageResponse } from 'takumi-js/response';
import nitroUILogo from '@/assets/nitroui-logo.svg?raw';
import { Logo } from '@/components/logo';
import { appName } from './shared';

/*
 * The images of the link previews. They look like the site in dark: its colors (the `--color-fd-*`
 * values of src/styles/global.css), a row of its ASCII bricks, its mark, and its type: medium
 * weight and tight tracking for titles, mono for labels and code. Geist is the font of the
 * renderer, as it is the one of the site.
 *
 * JPEG, as WhatsApp shows no preview for an image over 500 KB. Not WebP, as some crawlers do not
 * read it. The size and the format are `ogImage` in
 * src/lib/seo.ts.
 */

const colors = {
  background: '#0c0c0c',
  foreground: '#ededed',
  muted: '#a3a3a3',
  border: '#232323',
  accent: '#ff7a33',
  ascii: '#343434',
};

const mono = 'Geist Mono, monospace';

// The pictures the images use, by the name their `src` takes.
const images = [
  {
    src: 'nitroui-logo',
    // The letters of the wordmark take the text color.
    data: Buffer.from(nitroUILogo.replace('currentColor', colors.foreground)),
  },
];

function render(element: ReactNode) {
  return new ImageResponse(element, {
    width: 1200,
    height: 630,
    format: 'jpeg',
    quality: 85,
    images,
  });
}

/** The ground of the site, a row of its ASCII bricks along the bottom edge, and the content. */
function Canvas(props: { children: ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        padding: '56px 64px 72px',
        backgroundColor: colors.background,
        color: colors.foreground,
        fontFamily: 'Geist, sans-serif',
      }}
    >
      {props.children}
      <div
        style={{
          display: 'flex',
          position: 'absolute',
          left: 0,
          bottom: 22,
          gap: 14,
          fontFamily: mono,
          fontSize: 20,
          whiteSpace: 'nowrap',
          color: colors.ascii,
        }}
      >
        {bricks.map((name) => (
          <span
            key={name}
            style={{ color: name === 'Button' ? colors.accent : colors.ascii }}
          >
            [ {name} ]
          </span>
        ))}
      </div>
    </div>
  );
}

// The bricks of the row: components of the kit, as on the landing page.
const bricks = [
  'Card',
  'Switch',
  'Dialog',
  'Button',
  'Tabs',
  'Slider',
  'Avatar',
  'Menu',
  'Toast',
  'Input',
  'Chip',
  'Field',
  'Radio',
  'Item',
  'Icon',
  'Text',
  'Title',
];

/** The mark and the name of the site, as in its header. */
function Brand() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <Logo width={44} height={44} />
      <span style={{ fontSize: 30, fontWeight: 500, letterSpacing: '-0.02em' }}>
        {appName}
      </span>
    </div>
  );
}

/**
 * The image of the site: the title of the landing page, with the NitroUI wordmark in it, and its
 * primary button.
 */
export function renderSiteOgImage() {
  return render(
    <Canvas>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Brand />
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          marginTop: 'auto',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            fontSize: 72,
            fontWeight: 500,
            lineHeight: 1.05,
            letterSpacing: '-0.04em',
          }}
        >
          <span>Building blocks</span>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 18,
              marginTop: 14,
            }}
          >
            <span>for</span>
            {/* The letters of the wordmark sit on the baseline, at the cap height of the title. */}
            <img
              src="nitroui-logo"
              alt="NitroUI"
              style={{ height: '1.45em', marginTop: '-0.12em' }}
            />
          </div>
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 40,
            padding: '16px 28px',
            borderRadius: 8,
            backgroundColor: colors.foreground,
            color: colors.background,
            fontSize: 26,
            fontWeight: 500,
          }}
        >
          Getting started
        </div>
      </div>
    </Canvas>,
  );
}

/** The image of a docs page: its section as a label, its title and its description. */
export function renderDocsOgImage(page: {
  title: string;
  description?: string;
  section?: string;
}) {
  return render(
    <Canvas>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Brand />
        <span style={{ fontFamily: mono, fontSize: 24, color: colors.muted }}>
          nitro-ui-kit.dev
        </span>
      </div>
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          marginTop: 'auto',
          paddingTop: 40,
          borderTop: `1px solid ${colors.border}`,
        }}
      >
        {page.section && (
          <span
            style={{
              marginBottom: 20,
              fontFamily: mono,
              fontSize: 24,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: colors.muted,
            }}
          >
            {page.section}
          </span>
        )}
        <span
          style={{
            fontSize: 92,
            fontWeight: 500,
            lineHeight: 1.05,
            letterSpacing: '-0.03em',
            lineClamp: 2,
          }}
        >
          {page.title}
        </span>
        {page.description && (
          <p
            style={{
              margin: 0,
              marginTop: 24,
              maxWidth: 980,
              fontSize: 36,
              lineHeight: 1.35,
              color: colors.muted,
              lineClamp: 3,
            }}
          >
            {page.description}
          </p>
        )}
      </div>
    </Canvas>,
  );
}
