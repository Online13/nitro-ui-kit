import { expect, type App, type Locator, type Screen } from 'e2e';
import type { Device } from '@e2e-dev/mobile';

// A command can stall for 30 seconds on a Limrun simulator: a scroll has more time than its default.
const scroll = { timeout: 90_000 };

/** Starts the app fresh, and opens the screen of a component from its row in Home. */
export async function openScreen(app: App, screen: Screen, title: string) {
  await app.open();
  const row = screen.getByText(title);
  await screen.scrollUntilVisible(row, scroll);
  await row.tap();
}

/**
 * Presses the center of `target` with a finger. On Android, `tap()` activates the view that takes the
 * press, with no place: not enough for a view that reads where the finger is.
 */
export async function pressAt(screen: Screen, target: Locator) {
  const box = (await target.boundingBox())!;
  await screen.tapAt({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
}

/** Waits until `target` no longer moves, and returns its place: a list can still scroll by itself. */
export async function settledBox(target: Locator) {
  let last = await target.boundingBox();
  await expect
    .poll(async () => {
      const box = await target.boundingBox();
      const moved = box && last ? Math.abs(box.y - last.y) : Infinity;
      last = box;
      return moved;
    })
    .toBeLessThan(1);
  return last!;
}

/**
 * Scrolls until `target` is in the top part of the screen, or as high as the list goes, and waits for
 * the end of the scroll. Use it before a test reads a place or presses something:
 * `scrollUntilVisible` can stop with the target at the very bottom, still moving, or behind the
 * keyboard.
 */
export async function scrollToTop(
  device: Device,
  screen: Screen,
  target: Locator,
) {
  await screen.scrollUntilVisible(target, scroll);
  const { height } = await device.viewport();
  let box = await settledBox(target);
  for (let swipes = 0; swipes < 4 && box.y > height * 0.35; swipes++) {
    const x = box.x + box.width / 2;
    // From above the keyboard. Slow, so the list stops where the finger does.
    const y = height * 0.55;
    const distance = Math.min(box.y - height * 0.3, height * 0.35);
    await screen.swipe({
      from: { x, y },
      to: { x, y: y - distance },
      duration: 1500,
    });
    const next = await settledBox(target);
    // The end of the list.
    if (Math.abs(next.y - box.y) < 1) return;
    box = next;
  }
}
