import type { CSSProperties } from 'react';

/**
 * A text of a mockup that is typed letter by letter, then the caret, unless `caret` is false. The CSS shows the first
 * `--kit-typed` letters: see the "Typing" section of `preview.css`. The text wraps as it comes.
 */
export function TypedText({
  text,
  caret = true,
}: {
  text: string;
  caret?: boolean;
}) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span className="kit-typed" aria-hidden>
        {Array.from(text, (letter, index) => (
          <span key={index} style={{ '--i': index } as CSSProperties}>
            {letter}
          </span>
        ))}
        {caret && <span className="kit-caret" />}
      </span>
    </>
  );
}
