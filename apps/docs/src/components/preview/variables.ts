import {
  colorTokens,
  cssFontWeight,
  cssShadow,
  motion,
  opacity,
  palette,
  paletteColor,
  radius,
  radiusControl,
  shadow,
  sizes,
  spacing,
  typography,
} from '@/lib/kit-theme';

export type Scheme = 'light' | 'dark';

const kebab = (value: string) =>
  value.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function paletteVariables(): Record<string, string> {
  const variables: Record<string, string> = {};
  for (const [name, value] of Object.entries(palette)) {
    if (typeof value === 'string') variables[`--kit-palette-${name}`] = value;
    else
      for (const [step, color] of Object.entries(value))
        variables[`--kit-palette-${name}-${step}`] = color;
  }
  return variables;
}

/**
 * The kit theme as CSS variables, for the previews of `preview.css`. Colors and the shadow are the
 * tokens of `scheme`; the other groups are the same in both schemes.
 *
 * - `--kit-palette-<entry>`: `--kit-palette-gray-900`
 * - `--kit-color-<token>`: `--kit-color-on-primary`
 * - `--kit-shadow`: the `shadow` token as a `box-shadow` value
 * - `--kit-spacing-<key>`, `--kit-radius-<key>`, `--kit-size-<key>`: in px. `--kit-radius-control` is
 *   what `radius.control(height)` returns in the kit, for every height.
 * - `--kit-opacity-<key>`: a number, `--kit-opacity-disabled`
 * - `--kit-motion-<key>`: a number, `--kit-motion-pulse` (seconds: `calc(var(--kit-motion-pulse) * 1s)`)
 * - `--kit-type-<variant>-size`, `-line`, `-weight`
 *
 * They are set on the preview roots only, so they never mix with the site's `--color-fd-*`.
 */
export function previewVariables(scheme: Scheme): Record<string, string> {
  const variables = paletteVariables();
  for (const token of colorTokens)
    variables[`--kit-color-${kebab(token.name)}`] = paletteColor(token[scheme]);
  variables['--kit-shadow'] = cssShadow(shadow[scheme]);
  for (const [key, value] of Object.entries(spacing))
    variables[`--kit-spacing-${key}`] = `${value}px`;
  for (const [key, value] of Object.entries(radius))
    variables[`--kit-radius-${key}`] = `${value}px`;
  // `radius.control(height)`: the kit returns the same corner for every height.
  variables['--kit-radius-control'] = `${radiusControl}px`;
  for (const [key, value] of Object.entries(sizes))
    variables[`--kit-size-${kebab(key)}`] = `${value}px`;
  for (const [key, value] of Object.entries(opacity))
    variables[`--kit-opacity-${kebab(key)}`] = String(value);
  for (const [key, value] of Object.entries(motion))
    variables[`--kit-motion-${kebab(key)}`] = String(value);
  for (const [variant, style] of Object.entries(typography)) {
    const name = kebab(variant);
    variables[`--kit-type-${name}-size`] = `${style.fontSize}px`;
    variables[`--kit-type-${name}-line`] = `${style.lineHeight}px`;
    variables[`--kit-type-${name}-weight`] = String(
      cssFontWeight[style.fontWeight],
    );
  }
  return variables;
}
