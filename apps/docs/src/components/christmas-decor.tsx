import type { CSSProperties, ReactNode } from 'react';

const red = '#c8102e';
const darkRed = '#9d0c24';
const green = '#1f7a4d';
const darkGreen = '#14593a';
const gold = '#f2b632';
const skin = '#f6c9a8';
const snow = '#ffffff';
/** The edge of what is white: it must show on the white page. */
const edge = '#c9ced4';
const black = '#1c1c1c';
const brown = '#8a5a34';

/** CSS variables of a part, for its animation in christmas-play.css. */
const vars = (values: Record<`--${string}`, string | number>) =>
  values as CSSProperties;

/** Where the confetti of a gift lands: x, y, and the turn it makes. */
const confetti = [
  [-34, -26, -200],
  [-20, -44, 160],
  [-7, -54, -120],
  [8, -50, 240],
  [21, -42, -180],
  [35, -24, 140],
];

/** `play` is what it does when it is touched. Without it, the gift is a part of another drawing. */
function Gift({
  x,
  y,
  size,
  box,
  ribbon,
  play,
}: {
  x: number;
  y: number;
  size: number;
  box: string;
  ribbon: string;
  play?: 'open' | 'rattle' | 'flip';
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 48})`}>
      <g data-play={play}>
        {play === 'open' &&
          confetti.map(([toX, toY, turn], index) => (
            <rect
              key={index}
              className="play-bit gift-confetti"
              x="22"
              y="14"
              width="5"
              height="5"
              rx={index % 2 ? 2.5 : 1}
              fill={[gold, green, red][index % 3]}
              style={vars({
                '--x': `${toX}px`,
                '--y': `${toY}px`,
                '--turn': `${turn}deg`,
              })}
            />
          ))}
        <g className="gift-body">
          <g>
            <rect x="3" y="18" width="42" height="30" rx="2" fill={box} />
            <path d="M3 20h42v5H3z" fill="#000000" opacity="0.18" />
            <path d="M20 18h8v30h-8z" fill={ribbon} />
          </g>
          <g className="gift-lid">
            <rect y="10" width="48" height="12" rx="2" fill={box} />
            <path d="M20 10h8v12h-8z" fill={ribbon} />
            <g
              fill="none"
              stroke={ribbon}
              strokeWidth="4"
              strokeLinejoin="round"
            >
              <path
                className="gift-loop"
                d="M24 10C18 -2 6 -1 9 5c2 4 9 5 15 5Z"
              />
              <path
                className="gift-loop"
                d="M24 10C30 -2 42 -1 39 5c-2 4 -9 5 -15 5Z"
              />
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

function Ball({
  x,
  y,
  fill,
  order,
}: {
  x: number;
  y: number;
  fill: string;
  order: number;
}) {
  return (
    <circle
      className="tree-ball"
      cx={x}
      cy={y}
      r="3.5"
      fill={fill}
      style={vars({ '--order': order })}
    />
  );
}

/** Each tier holds the one above it, so the tree bends more at the top. */
function Tree({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 100})`}>
      <g data-play="tree">
        <path d="M34 86h12v14H34z" fill={brown} />
        <g className="tree-tier">
          <path d="M40 40 76 88H4Z" fill={darkGreen} />
          <Ball x={22} y={78} fill={gold} order={3} />
          <Ball x={41} y={75} fill={red} order={4} />
          <Ball x={59} y={80} fill={snow} order={5} />
          <g className="tree-tier">
            <path d="M40 22 69 64H11Z" fill={green} />
            <Ball x={30} y={54} fill={red} order={1} />
            <Ball x={50} y={58} fill={gold} order={2} />
            <g className="tree-tier">
              <path d="M40 6 61 40H19Z" fill={darkGreen} />
              <path
                d="M40 6 61 40c-5 3-9-2-13 0s-7 2-11 0-9 3-18 0Z"
                fill={snow}
                stroke={edge}
                strokeWidth="1"
              />
              <path
                className="tree-star"
                d="m40 -3 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L40 9.4l-5.3 2.8 1.1-5.9-4.3-4.1 5.9-.8Z"
                fill={gold}
              />
            </g>
          </g>
        </g>
        {[14, 24, 33, 47, 57, 67].map((left, index) => (
          <circle
            key={left}
            className="play-bit tree-snow"
            cx={left}
            cy={40 - Math.abs(40 - left) * 0.2}
            r={2 + (index % 3) * 0.6}
            fill={snow}
            stroke={edge}
            strokeWidth="0.8"
            style={vars({ '--order': (index * 2) % 5 })}
          />
        ))}
      </g>
    </g>
  );
}

/** The head of Santa: 48 wide, the chin at 0. */
function SantaHead() {
  return (
    <>
      <circle cx="0" cy="-24" r="17" fill={skin} />
      <path
        d="M-19 -26C-22 -4 -12 8 0 8S22 -4 19 -26C14 -16 8 -17 0 -17S-14 -16 -19 -26Z"
        fill={snow}
        stroke={edge}
        strokeWidth="1"
      />
      <path
        className="santa-moustache"
        d="M0 -15C-4 -20 -12 -17 -12 -13C-7 -10 -3 -11 0 -13C3 -11 7 -10 12 -13C12 -17 4 -20 0 -15Z"
        fill={snow}
        stroke={edge}
        strokeWidth="1"
      />
      <circle cx="0" cy="-19.5" r="3.2" fill="#e79a80" />
      <g className="santa-eyes">
        <circle cx="-6.5" cy="-25" r="1.9" fill={black} />
        <circle cx="6.5" cy="-25" r="1.9" fill={black} />
      </g>
      <path
        d="M-17 -33C-15 -52 0 -60 14 -53C24 -48 28 -38 28 -28C24 -33 20 -35 16 -34L17 -33Z"
        fill={red}
      />
      <rect
        x="-20"
        y="-38"
        width="40"
        height="9"
        rx="4.5"
        fill={snow}
        stroke={edge}
        strokeWidth="1"
      />
      <circle
        className="santa-pompom"
        cx="28"
        cy="-25"
        r="5.5"
        fill={snow}
        stroke={edge}
        strokeWidth="1"
      />
    </>
  );
}

/** `order` is its place from the sleigh: the jump goes down the line. */
function Reindeer({
  x,
  nose,
  order,
}: {
  x: number;
  nose: string;
  order: number;
}) {
  return (
    <g transform={`translate(${x} 0)`}>
      <g className="deer" style={vars({ '--order': order })}>
        <g stroke={brown} strokeWidth="4" strokeLinecap="round" fill="none">
          <path className="deer-back" d="M10 58 0 72M16 60 12 76" />
          <path className="deer-front" d="M38 58 50 68M34 60 44 75" />
        </g>
        <ellipse cx="25" cy="52" rx="20" ry="10.5" fill={brown} />
        <g className="deer-head">
          <path d="M36 50 46 28 56 32 45 56Z" fill={brown} />
          <ellipse
            cx="55"
            cy="29"
            rx="10"
            ry="6.5"
            fill={brown}
            transform="rotate(14 55 29)"
          />
          <path
            d="M48 23 42 8M45 15 37 13M52 22 54 7M53 14 60 9"
            stroke="#c79a6b"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="54" cy="27" r="1.5" fill={black} />
          {nose === red && (
            <circle
              className="play-bit deer-glow"
              cx="64.5"
              cy="31.5"
              r="9"
              fill={red}
            />
          )}
          <circle cx="64.5" cy="31.5" r="3" fill={nose} />
          <path d="M36 43 45 47" stroke={red} strokeWidth="4" />
        </g>
        <circle className="deer-tail" cx="4" cy="47" r="3.5" fill={snow} />
      </g>
    </g>
  );
}

const drawings = {
  /** Sits on an edge: the edge is at 96, and the boots hang under it. */
  santa: {
    viewBox: '0 0 120 128',
    body: (
      <g data-play="santa">
        <g className="santa-leg">
          <path d="M36 88h22v24H36z" fill={darkRed} />
          <path d="M34 110h25v9c0 4-3 6-7 6H34c-6 0-8-7-3-10Z" fill={brown} />
        </g>
        <g className="santa-leg">
          <path d="M62 88h22v24H62z" fill={darkRed} />
          <path
            d="M61 110h25l3 5c5 3 3 10-3 10H68c-4 0-7-2-7-6Z"
            fill={brown}
          />
        </g>
        <g className="santa-belly">
          <path
            d="M60 48C38 48 28 66 27 86C27 94 32 98 40 98H80C88 98 93 94 93 86C92 66 82 48 60 48Z"
            fill={red}
          />
          <path d="M27 80h66v9H27z" fill={black} />
          <rect
            x="53"
            y="78"
            width="14"
            height="13"
            rx="2"
            fill="none"
            stroke={gold}
            strokeWidth="3"
          />
        </g>
        <path
          d="M34 62C22 68 18 78 21 90"
          stroke={red}
          strokeWidth="14"
          strokeLinecap="round"
          fill="none"
        />
        <g fill={snow} stroke={edge} strokeWidth="1">
          <rect x="13" y="85" width="17" height="7" rx="3.5" />
        </g>
        <circle cx="22" cy="96" r="6.5" fill={green} />
        <g className="santa-arm">
          <path
            d="M86 62C98 56 104 46 104 34"
            stroke={red}
            strokeWidth="14"
            strokeLinecap="round"
            fill="none"
          />
          <g className="santa-hand">
            <rect
              x="96"
              y="27"
              width="17"
              height="7"
              rx="3.5"
              fill={snow}
              stroke={edge}
              strokeWidth="1"
            />
            <circle cx="105" cy="21" r="6.5" fill={green} />
          </g>
        </g>
        <g className="santa-head">
          <g transform="translate(60 60)">
            <SantaHead />
          </g>
        </g>
        {[
          [18, 44],
          [6, 27],
          [22, 10],
        ].map(([x, y], index) => (
          <text
            key={y}
            className="play-bit santa-ho"
            x={x}
            y={y}
            textAnchor="middle"
            style={vars({ '--order': index })}
          >
            Ho
          </text>
        ))}
      </g>
    ),
  },
  sleigh: {
    viewBox: '0 0 420 100',
    body: (
      <g data-play="sleigh">
        <path
          d="M112 62C190 50 290 58 398 46"
          stroke={gold}
          strokeWidth="1.5"
          fill="none"
        />
        <g className="play-bit sleigh-drop">
          <g className="sleigh-drop-fall">
            <Gift x={34} y={16} size={18} box={red} ribbon={gold} />
          </g>
        </g>
        <Reindeer x={170} nose={black} order={0} />
        <Reindeer x={250} nose={black} order={1} />
        <Reindeer x={330} nose={red} order={2} />
        <g className="sleigh-seat">
          <path
            d="M8 34C2 24 14 16 24 24C36 40 26 56 48 58H92C104 58 108 48 118 46C120 66 108 82 88 82H40C16 82 14 54 8 34Z"
            fill={darkRed}
          />
          <path d="M24 66h86l-4 6H27z" fill={gold} />
          <path
            d="M22 92H116C128 92 130 84 124 80M42 82v10M92 82v10"
            stroke={gold}
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M30 56C24 36 34 26 48 28C58 30 62 44 58 58Z" fill={brown} />
          <Gift x={32} y={16} size={18} box={green} ribbon={gold} />
          <g transform="translate(80 40) scale(0.62)">
            <path d="M-24 30C-24 6 -14 -2 0 -2S24 6 24 30Z" fill={red} />
            <path
              d="M14 10 40 20"
              stroke={red}
              strokeWidth="11"
              strokeLinecap="round"
            />
            <circle cx="45" cy="21" r="6" fill={black} />
            <SantaHead />
          </g>
        </g>
      </g>
    ),
  },
  snowman: {
    viewBox: '0 0 110 120',
    body: (
      <g data-play="snowman">
        <g stroke={brown} strokeWidth="3.5" strokeLinecap="round">
          <path className="snowman-left" d="M24 66 6 48M12 54 4 56" />
          <path className="snowman-right" d="M86 66 104 50M98 55 106 58" />
        </g>
        <g className="snowman-body">
          <circle
            cx="55"
            cy="88"
            r="31"
            fill={snow}
            stroke={edge}
            strokeWidth="1.5"
          />
          <circle cx="52" cy="82" r="2.8" fill={black} />
          <circle cx="52" cy="96" r="2.8" fill={black} />
        </g>
        <g className="snowman-head">
          <circle
            cx="55"
            cy="45"
            r="22"
            fill={snow}
            stroke={edge}
            strokeWidth="1.5"
          />
          <circle cx="47" cy="40" r="2.6" fill={black} />
          <circle cx="63" cy="40" r="2.6" fill={black} />
          <path
            className="snowman-nose"
            d="M55 45 78 50 55 52Z"
            fill="#f07a24"
          />
          <g className="snowman-hat">
            <g fill="#4a4a4a">
              <rect x="31" y="22" width="48" height="5" rx="2.5" />
              <rect x="39" y="0" width="32" height="24" rx="2" />
            </g>
            <path d="M39 15h32v6H39z" fill={green} />
          </g>
        </g>
        <path
          className="snowman-scarf"
          d="m64 66 12 20-9 3-10-20z"
          fill={darkRed}
        />
        <path d="M36 57c12 9 26 9 38 0l3 8c-14 10-30 10-44 0Z" fill={red} />
      </g>
    ),
  },
  gifts: {
    viewBox: '0 0 130 72',
    body: (
      <>
        <Gift x={2} y={22} size={50} box={green} ribbon={red} play="rattle" />
        <Gift x={76} y={27} size={45} box={gold} ribbon={green} play="flip" />
        <Gift x={38} y={10} size={62} box={red} ribbon={gold} play="open" />
      </>
    ),
  },
  trees: {
    viewBox: '0 0 220 100',
    body: (
      <>
        <Tree x={0} y={30} size={70} />
        <Tree x={48} y={4} size={96} />
        <Gift x={124} y={74} size={26} box={red} ribbon={gold} play="flip" />
        <Tree x={150} y={20} size={80} />
      </>
    ),
  },
} satisfies Record<string, { viewBox: string; body: ReactNode }>;

/**
 * A drawing of the Christmas theme. It shows in that theme only, and its place is set by its name:
 * see src/styles/christmas.css. Its parts with `data-play` move when they are touched: see
 * src/styles/christmas-play.css.
 */
export function ChristmasDecor({ name }: { name: keyof typeof drawings }) {
  const { viewBox, body } = drawings[name];
  return (
    <svg
      className="christmas-decor"
      data-decor={name}
      viewBox={viewBox}
      aria-hidden
    >
      {body}
    </svg>
  );
}
