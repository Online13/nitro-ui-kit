import type { App, Locator, Screen } from 'e2e';
import type { Device } from '@e2e-dev/mobile';

/** Starts the app fresh, and opens the screen of a component from its row in Home. */
export async function openScreen(app: App, screen: Screen, title: string) {
  await app.open();
  const row = screen.getByText(title);
  await screen.scrollUntilVisible(row);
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

/** Scrolls until `target` is in the top part of the screen, so the keyboard does not cover it. */
export async function scrollAboveKeyboard(
  device: Device,
  screen: Screen,
  target: Locator,
) {
  await screen.scrollUntilVisible(target);
  const box = (await target.boundingBox())!;
  const top = (await device.viewport()).height * 0.3;
  if (box.y <= top) return;
  // Slow, so the list stops where the finger does.
  const x = box.x + box.width / 2;
  await screen.swipe({
    from: { x, y: box.y },
    to: { x, y: top },
    duration: 1500,
  });
}
