import { asMarkdown } from 'fumadocs-core/server';
import { colorTokens, schemeBackground } from '@/lib/kit-theme';
import { InlineCode } from './inline-code';
import { markdownTable } from './markdown-table';

type Scheme = keyof typeof schemeBackground;

/**
 * A color on the `background` of its scheme, so a translucent color shows as it does in the
 * app. The outline keeps a color that matches the background visible.
 */
function Swatch({ color, scheme }: { color: string; scheme: Scheme }) {
  return (
    <div className="p-3" style={{ background: schemeBackground[scheme] }}>
      <div
        className="h-12 rounded-md"
        style={{
          background: color,
          boxShadow: 'inset 0 0 0 1px rgba(128, 128, 128, 0.35)',
        }}
      />
    </div>
  );
}

/**
 * Every color token of the kit theme: its light and dark values side by side, its role, and the
 * components that read it. A Markdown table in the Markdown output of the page.
 */
export function ColorTokens() {
  if (asMarkdown())
    return markdownTable(
      ['Token', 'Role', 'Light', 'Dark', 'Used by'],
      colorTokens.map((token) => [
        `\`${token.name}\``,
        token.role,
        `\`${token.light}\``,
        `\`${token.dark}\``,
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
            <Swatch color={token.light} scheme="light" />
            <Swatch color={token.dark} scheme="dark" />
          </div>
          <div className="grid grid-cols-2 border-b font-mono text-xs">
            <div className="px-3 py-2">
              <span className="text-fd-muted-foreground">light </span>
              {token.light}
            </div>
            <div className="border-s px-3 py-2">
              <span className="text-fd-muted-foreground">dark </span>
              {token.dark}
            </div>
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
