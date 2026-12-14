import type { SVGProps } from 'react';

/**
 * The nitro-ui-kit mark. The three bricks of the base take the text color; the brick on top
 * keeps the orange of the NitroUI logo.
 */
export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 128 128" fill="currentColor" aria-hidden {...props}>
      <rect x="12" y="88" width="104" height="28" rx="10" />
      <rect x="12" y="52" width="40" height="28" rx="10" />
      <rect x="60" y="52" width="56" height="28" rx="10" />
      <rect
        x="30"
        y="15"
        width="72"
        height="28"
        rx="10"
        fill="#ff5a0b"
        transform="rotate(-4 66 29)"
      />
    </svg>
  );
}
