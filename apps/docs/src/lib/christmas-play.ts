/*
 * The decorations of the Christmas theme move when they are touched, with a mouse or a finger. This
 * script only says when: it sets `data-playing` on what is touched, and takes it away when the
 * animations are over. So a movement always ends, even when the pointer is gone. The animations are
 * in src/styles/christmas-play.css, and their names start with `play-`.
 */
const playable =
  '[data-play], .home-brick, #nd-page > h1, .docs-rule, #nd-sidebar p';

function find(target: EventTarget | null) {
  if (!(target instanceof Element)) return null;
  return (
    target.closest<HTMLElement | SVGElement>(playable) ??
    // The hat is small: the whole link of the logo moves it.
    target.closest('a')?.querySelector<SVGElement>('[data-play="hat"]') ??
    null
  );
}

async function play(element: HTMLElement | SVGElement) {
  if ('playing' in element.dataset) return;
  element.dataset.playing = '';
  const animations = element
    .getAnimations({ subtree: true })
    .filter(
      (animation) =>
        animation instanceof CSSAnimation &&
        animation.animationName.startsWith('play-'),
    );
  await Promise.allSettled(animations.map(({ finished }) => finished));
  delete element.dataset.playing;
}

function touch(event: PointerEvent) {
  if (document.documentElement.dataset.season !== 'christmas') return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const element = find(event.target);
  if (!element) return;
  // Once when the pointer comes in, not each time it goes from a part to another.
  if (event.type === 'pointerover' && find(event.relatedTarget) === element)
    return;
  play(element);
}

document.addEventListener('pointerover', touch, { passive: true });
document.addEventListener('pointerdown', touch, { passive: true });
