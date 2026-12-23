import type { CSSProperties, ReactNode } from 'react';
import { asMarkdown } from 'fumadocs-core/server';
import {
  cssFontWeight,
  cssShadow,
  motion,
  paletteColor,
  radius,
  radiusControl,
  schemeBackground,
  schemeSurface,
  shadow,
  sizes,
  spacing,
  typography,
} from '@/lib/kit-theme';
import { markdownTable } from './markdown-table';

/*
 * The visuals of the constant tokens of the kit theme, one per Theming page. Each renders as a
 * Markdown table in the Markdown output of the page.
 */

/** The bordered frame of a token visual, it scrolls when its content is wider than the page. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="not-prose my-6 overflow-x-auto rounded-lg border bg-fd-card text-sm">
      {children}
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <span className="font-mono text-xs">{children}</span>;
}

function Value({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-xs text-fd-muted-foreground">
      {children}
    </span>
  );
}

/** The font of the samples: the system font, as in a NitroUI app. */
const systemFont =
  'system-ui, -apple-system, "SF Pro Text", Roboto, "Segoe UI", sans-serif';

/** Each typography variant, drawn at its size, line height and weight. */
export function TypographyScale() {
  const entries = Object.entries(typography);
  if (asMarkdown())
    return markdownTable(
      ['Variant', 'Size', 'Line height', 'Weight'],
      entries.map(([key, style]) => [
        `\`${key}\``,
        String(style.fontSize),
        String(style.lineHeight),
        `\`${style.fontWeight}\``,
      ]),
    );

  return (
    <Frame>
      <div className="min-w-[32rem] divide-y">
        {entries.map(([key, style]) => (
          <div
            key={key}
            className="grid items-baseline gap-4 px-4 py-3"
            style={{ gridTemplateColumns: '7rem 1fr 10rem' }}
          >
            <Label>{key}</Label>
            <div
              className="truncate"
              style={{
                fontFamily: systemFont,
                fontSize: style.fontSize,
                lineHeight: `${style.lineHeight}px`,
                fontWeight: cssFontWeight[style.fontWeight],
              }}
            >
              Your changes are saved
            </div>
            <Value>
              {style.fontSize} / {style.lineHeight} · {style.fontWeight}
            </Value>
          </div>
        ))}
      </div>
    </Frame>
  );
}

/** Each spacing step, drawn as a bar of its length. */
export function SpacingScale() {
  const entries = Object.entries(spacing);
  if (asMarkdown())
    return markdownTable(
      ['Key', 'Value'],
      entries.map(([key, value]) => [`\`${key}\``, String(value)]),
    );

  return (
    <Frame>
      <div
        className="grid items-center gap-x-4 gap-y-3 p-4"
        style={{ gridTemplateColumns: '4rem 2rem 1fr' }}
      >
        {entries.map(([key, value]) => (
          <div key={key} className="contents">
            <Label>{key}</Label>
            <Value>{value}</Value>
            <div
              className="h-4 rounded-sm bg-fd-primary"
              style={{ width: value * 4 }}
            />
          </div>
        ))}
      </div>
      <p className="border-t px-4 py-2 text-xs text-fd-muted-foreground">
        Bars drawn at 4 times their size.
      </p>
    </Frame>
  );
}

/**
 * Each radius, on a square of 64, `radius.full` on a square of `sizes.hitTarget`, and
 * `radius.control` on a control as high as `sizes.hitTarget`.
 */
export function RadiusScale() {
  const entries = Object.entries(radius);
  const full = sizes.hitTarget;
  const control = sizes.hitTarget;
  if (asMarkdown())
    return markdownTable(
      ['Key', 'Value'],
      [
        ...entries.map(([key, value]) => [`\`${key}\``, String(value)]),
        ['`full(size)`', '`size / 2`'],
        ['`control(height)`', String(radiusControl)],
      ],
    );

  return (
    <Frame>
      <div className="flex flex-wrap items-end gap-8 p-4">
        {entries.map(([key, value]) => (
          <div key={key} className="flex flex-col items-center gap-2">
            <div
              className="size-16 border-2 border-fd-primary bg-fd-muted"
              style={{ borderRadius: value }}
            />
            <Label>{key}</Label>
            <Value>{value}</Value>
          </div>
        ))}
        <div className="flex flex-col items-center gap-2">
          <div
            className="border-2 border-fd-primary bg-fd-muted"
            style={{ width: full, height: full, borderRadius: full / 2 }}
          />
          <Label>full({full})</Label>
          <Value>{full / 2}</Value>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div
            className="w-24 border-2 border-fd-primary bg-fd-muted"
            style={{ height: control, borderRadius: radiusControl }}
          />
          <Label>control({control})</Label>
          <Value>{radiusControl}</Value>
        </div>
      </div>
    </Frame>
  );
}

/** `hitTarget` and `icon` as squares, `hairline` as a line, `avatar` as a circle, at their size. */
export function SizesScale() {
  if (asMarkdown())
    return markdownTable(
      ['Key', 'Value'],
      Object.entries(sizes).map(([key, value]) => [
        `\`${key}\``,
        String(value),
      ]),
    );

  return (
    <Frame>
      <div className="flex flex-wrap items-end gap-10 p-4">
        <div className="flex flex-col items-center gap-2">
          <div
            className="rounded-sm bg-fd-primary"
            style={{ width: sizes.hitTarget, height: sizes.hitTarget }}
          />
          <Label>hitTarget</Label>
          <Value>{sizes.hitTarget}</Value>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div
            className="rounded-sm bg-fd-primary"
            style={{ width: sizes.icon, height: sizes.icon }}
          />
          <Label>icon</Label>
          <Value>{sizes.icon}</Value>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div className="flex h-11 w-24 items-center">
            <div
              className="w-full bg-fd-foreground"
              style={{ height: sizes.hairline }}
            />
          </div>
          <Label>hairline</Label>
          <Value>{sizes.hairline}</Value>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div
            className="rounded-full bg-fd-primary"
            style={{ width: sizes.avatar, height: sizes.avatar }}
          />
          <Label>avatar</Label>
          <Value>{sizes.avatar}</Value>
        </div>
      </div>
    </Frame>
  );
}

/** The `shadow` of each scheme, under a white circle on a `surface` of the scheme. */
export function ShadowPreview() {
  const schemes = ['light', 'dark'] as const;
  if (asMarkdown())
    return markdownTable(
      ['Key', 'Light', 'Dark'],
      [
        ...(['offsetX', 'offsetY', 'blurRadius'] as const).map((key) => [
          `\`${key}\``,
          String(shadow.light[key]),
          String(shadow.dark[key]),
        ]),
        [
          '`color`',
          ...schemes.map(
            (scheme) =>
              `\`${shadow[scheme].color}\` (\`${paletteColor(shadow[scheme].color)}\`)`,
          ),
        ],
      ],
    );

  return (
    <Frame>
      <div className="grid sm:grid-cols-2">
        {schemes.map((scheme) => (
          <div key={scheme}>
            <div
              className="flex justify-center p-10"
              style={{ background: schemeBackground[scheme] }}
            >
              <div
                className="flex items-center justify-center rounded-2xl p-10"
                style={{ background: schemeSurface[scheme] }}
              >
                <div
                  className="size-14 rounded-full bg-white"
                  style={{ boxShadow: cssShadow(shadow[scheme]) }}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1 p-4">
              <Label>{scheme}</Label>
              <Value>
                offset {shadow[scheme].offsetX}, {shadow[scheme].offsetY} · blur{' '}
                {shadow[scheme].blurRadius} · {shadow[scheme].color}
              </Value>
            </div>
          </div>
        ))}
      </div>
    </Frame>
  );
}

/**
 * The press and pulse animations, in CSS with the token values: a square that scales to
 * `pressScale` while pressed, a square that dims to `pressOpacity` while pressed, and a square
 * whose opacity goes to `pulseOpacity` and back.
 */
export function MotionPreview() {
  if (asMarkdown())
    return markdownTable(
      ['Key', 'Value'],
      [
        ['`press`', `${motion.press} s`],
        ['`pressScale`', String(motion.pressScale)],
        ['`pressOpacity`', String(motion.pressOpacity)],
        ['`sheet`', `${motion.sheet} s`],
        ['`pulse`', `${motion.pulse} s`],
        ['`pulseOpacity`', String(motion.pulseOpacity)],
      ],
    );

  return (
    <Frame>
      <div className="grid gap-6 p-4 sm:grid-cols-2">
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            className="kit-motion-press size-20 rounded-lg bg-fd-primary"
            style={
              {
                '--kit-press': `${motion.press}s`,
                '--kit-press-scale': motion.pressScale,
              } as CSSProperties
            }
            aria-label="Press to see the press animation"
          />
          <Label>press · pressScale</Label>
          <Value>
            {motion.press} s · {motion.pressScale}, press and hold
          </Value>
        </div>
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            className="kit-motion-press-opacity size-20 rounded-lg bg-fd-primary"
            style={
              {
                '--kit-press': `${motion.press}s`,
                '--kit-press-opacity': motion.pressOpacity,
              } as CSSProperties
            }
            aria-label="Press to see the press opacity"
          />
          <Label>press · pressOpacity</Label>
          <Value>
            {motion.press} s · {motion.pressOpacity}, press and hold
          </Value>
        </div>
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            className="kit-motion-sheet size-20 overflow-hidden rounded-lg border bg-fd-muted"
            style={{ '--kit-sheet': `${motion.sheet}s` } as CSSProperties}
            aria-label="Press to see the sheet animation"
          >
            <span className="block size-full rounded-t-lg bg-fd-primary" />
          </button>
          <Label>sheet</Label>
          <Value>{motion.sheet} s, press and hold</Value>
        </div>
        <div className="flex flex-col items-center gap-3">
          <div
            className="kit-motion-pulse size-20 rounded-lg bg-fd-primary"
            style={
              {
                '--kit-pulse': `${motion.pulse}s`,
                '--kit-pulse-opacity': motion.pulseOpacity,
              } as CSSProperties
            }
          />
          <Label>pulse · pulseOpacity</Label>
          <Value>
            {motion.pulse} s · {motion.pulseOpacity}
          </Value>
        </div>
      </div>
    </Frame>
  );
}
