import { asMarkdown } from 'fumadocs-core/server';
import {
  colorTokens,
  palette,
  paletteColor,
  schemeBackground,
  type PaletteRef,
} from '@/lib/kit-theme';
import { InlineCode } from './inline-code';
import { markdownTable } from './markdown-table';

type Scheme = keyof typeof schemeBackground;

/** The outline of a swatch, it keeps a color that matches its background visible. */
const outline = 'inset 0 0 0 1px rgba(128, 128, 128, 0.35)';

/** A color on the `background` of its scheme, as it shows on a screen of that scheme. */
function SchemeSwatch({ color, scheme }: { color: string; scheme: Scheme }) {
  return (
    <div className="p-3" style={{ background: schemeBackground[scheme] }}>
      <div
        className="h-12 rounded-md"
        style={{ background: color, boxShadow: outline }}
      />
    </div>
  );
}

/** A palette entry with its value, as a token card shows it under a swatch. */
function Ref({ scheme, refName }: { scheme: Scheme; refName: PaletteRef }) {
  return (
    <div className="flex flex-col px-3 py-2">
      <span>
        <span className="text-fd-muted-foreground">{scheme} </span>
        {refName}
      </span>
      <span className="text-fd-muted-foreground">{paletteColor(refName)}</span>
    </div>
  );
}

/**
 * Every color token of the kit theme: the palette entries it takes in light and in dark, side by
 * side, its role, and the components that read it. A Markdown table in the Markdown output of
 * the page.
 */
export function ColorTokens() {
  const cell = (ref: PaletteRef) => `\`${ref}\` (\`${paletteColor(ref)}\`)`;
  if (asMarkdown())
    return markdownTable(
      ['Token', 'Role', 'Light', 'Dark', 'Used by'],
      colorTokens.map((token) => [
        `\`${token.name}\``,
        token.role,
        cell(token.light),
        cell(token.dark),
        token.usedBy,
      ]),
    );

  return (
    <div className="not-prose my-6 grid gap-4 sm:grid-cols-2">
      {colorTokens.map((token) => (
        <div
          key={token.name}
          className="overflow-hidden rounded-lg border bg-fd-card text-sm"
        >
          <div className="grid grid-cols-2 border-b">
            <SchemeSwatch color={paletteColor(token.light)} scheme="light" />
            <SchemeSwatch color={paletteColor(token.dark)} scheme="dark" />
          </div>
          <div className="grid grid-cols-2 divide-x border-b font-mono text-xs">
            <Ref scheme="light" refName={token.light} />
            <Ref scheme="dark" refName={token.dark} />
          </div>
          <div className="flex flex-col gap-2 p-3">
            <code className="font-mono font-medium text-fd-foreground">
              {token.name}
            </code>
            <p>
              <InlineCode text={token.role} />
            </p>
            <p className="text-fd-muted-foreground">
              <span className="font-mono text-xs uppercase tracking-wider">
                Used by{' '}
              </span>
              <InlineCode text={token.usedBy} />
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * The palette entries, as `[ref, value]`, in rows: the single colors (`white`, `black`)
 * together, then one row per scale.
 */
function paletteEntries(): { group: string; entries: [string, string][] }[] {
  const singles: [string, string][] = [];
  const scales: { group: string; entries: [string, string][] }[] = [];
  for (const [group, value] of Object.entries(palette)) {
    if (typeof value === 'string') singles.push([group, value]);
    else
      scales.push({
        group,
        entries: Object.entries(value).map(
          ([step, color]): [string, string] => [`${group}[${step}]`, color],
        ),
      });
  }
  return [
    { group: singles.map(([ref]) => ref).join(', '), entries: singles },
    ...scales,
  ];
}

/**
 * The base palette of the kit theme: a swatch per entry, one row per scale.
 */
export function PaletteGrid() {
  const groups = paletteEntries();
  if (asMarkdown())
    return markdownTable(
      ['Entry', 'Value'],
      groups.flatMap(({ entries }) =>
        entries.map(([ref, value]) => [`\`${ref}\``, `\`${value}\``]),
      ),
    );

  return (
    <div className="not-prose my-6 flex flex-col gap-5 rounded-lg border bg-fd-card p-4 text-sm">
      {groups.map(({ group, entries }) => (
        <div key={group} className="flex flex-col gap-2">
          <span className="font-mono text-xs">{group}</span>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-3">
            {entries.map(([ref, value]) => (
              <div key={ref} className="flex flex-col gap-1">
                <div
                  className="h-10 rounded-md"
                  style={{ background: value, boxShadow: outline }}
                />
                <span className="font-mono text-xs">{ref}</span>
                <span className="font-mono text-[0.65rem] leading-tight text-fd-muted-foreground">
                  {value}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
