/*
 * What the looping figures of the landing page share (home-figure.astro, home-stack.astro).
 * For the browser.
 */
export const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Types a text in an element, with a caret, as someone would. */
export async function type(element: HTMLElement, text: string) {
  element.dataset.caret = '';
  await wait(400);
  for (const character of text) {
    element.textContent += character;
    await wait(25 + Math.random() * 35);
  }
  await wait(400);
  delete element.dataset.caret;
}

/**
 * Holds a loop while its figure is out of the window. `ready` resolves once the figure is visible,
 * with `false` when the page was left: the loop must then end.
 */
export function whileVisible(figure: HTMLElement) {
  let visible = false;
  const observer = new IntersectionObserver(
    ([entry]) => (visible = entry.isIntersecting),
    { threshold: 0.35 },
  );
  observer.observe(figure);
  return async function ready() {
    while (figure.isConnected && !visible) await wait(250);
    if (!figure.isConnected) observer.disconnect();
    return figure.isConnected;
  };
}
