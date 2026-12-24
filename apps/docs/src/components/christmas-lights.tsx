import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useChristmas } from '@/lib/season';

/** The bulbs of a piece of the string, 160px long: the same as in src/styles/christmas.css. */
const bulbs = [
  { x: 16, y: 9, fill: '#c8102e' },
  { x: 40, y: 12, fill: '#f2b632' },
  { x: 64, y: 9, fill: '#1f9a5d' },
  { x: 96, y: 9, fill: '#f2b632' },
  { x: 120, y: 12, fill: '#c8102e' },
  { x: 144, y: 9, fill: '#1f9a5d' },
];

/** Enough for a window of 3840px: what is too long is cut. */
const pieces = Array.from({ length: 24 }, (_, index) => index * 160);

/** The string of lights of the Christmas theme. A bulb swings and lights up when it is touched. */
export function ChristmasLights() {
  if (!useChristmas()) return null;
  return (
    <div className="christmas-lights" aria-hidden>
      <svg width={pieces.length * 160} height="28">
        {pieces.map((left) => (
          <path
            key={left}
            d={`M${left} 0q40 14 80 0q40 14 80 0`}
            fill="none"
            stroke="#808080"
            strokeWidth="1.2"
          />
        ))}
        {pieces.flatMap((left) =>
          bulbs.map(({ x, y, fill }) => (
            <g key={left + x} data-play="bulb" style={{ color: fill }}>
              {/* A bulb is small: this is what the pointer touches. */}
              <circle cx={left + x} cy={y} r="8" fill="transparent" />
              <ellipse
                className="bulb"
                cx={left + x}
                cy={y}
                rx="3"
                ry="4.2"
                fill={fill}
                stroke="#606060"
                strokeWidth="0.5"
              />
            </g>
          )),
        )}
      </svg>
    </div>
  );
}

/** The string of lights under the header of the docs. The header is drawn by Fumadocs. */
export function ChristmasHeaderLights() {
  const [header, setHeader] = useState<HTMLElement | null>(null);
  useEffect(() => setHeader(document.getElementById('nd-subnav')), []);
  return header && createPortal(<ChristmasLights />, header);
}
