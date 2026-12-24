import type { SVGProps } from 'react';

/**
 * The nitro-ui-kit mark. The three bricks of the base take the text color; the brick on top
 * keeps the orange of the NitroUI logo. In the Christmas theme it wears a hat (src/styles/christmas.css), which
 * goes out of the box of the mark.
 */
export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 128 128"
      fill="currentColor"
      overflow="visible"
      aria-hidden
      {...props}
    >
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
      <g className="logo-hat" transform="translate(58 13) rotate(-14)">
        <g data-play="hat">
          <path
            d="M-30 0C-26 -26 -6 -40 14 -36C28 -33 36 -22 38 -10C32 -16 26 -17 22 -15C26 -10 28 -5 28 0Z"
            fill="#c8102e"
          />
          <g fill="#ffffff" stroke="#b4b4b4" strokeWidth="2">
            <rect x="-36" y="-6" width="70" height="14" rx="7" />
            <circle className="hat-pompom" cx="39" cy="-6" r="8" />
          </g>
        </g>
      </g>
    </svg>
  );
}
