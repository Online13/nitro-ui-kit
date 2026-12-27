import { expect } from 'e2e';
import { test } from '@e2e-dev/mobile';
import { openScreen } from './helpers';

test('a press on a Pressable counts', async ({ app, screen }) => {
  await openScreen(app, screen, 'Pressable');

  await screen.getByText('Press me').tap();
  await expect(screen.getByText(/Tile pressed\. 1 press in/)).toBeVisible();

  await screen.getByText('Press me').tap();
  await expect(screen.getByText(/Tile pressed\. 2 presses in/)).toBeVisible();
});

test('a finger that moves away cancels the press', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'Pressable');
  const tile = screen.getByText('Tap, hold, drag or scroll from here');
  await screen.scrollUntilVisible(tile);

  // Sideways, so the scroll view does not take the touch. Slow, so the press starts first: inside
  // a scroll view, onPressIn waits 0.1 to 0.15 second.
  const box = (await tile.boundingBox())!;
  const { width } = await device.viewport();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await screen.swipe({
    from: { x, y },
    to: { x: x + width / 10, y },
    duration: 1500,
  });

  // The whole text: no onPress after onPressOut.
  await expect(screen.getByText('onPressIn → onPressOut(true)')).toBeVisible();
});

test('a Pressable inside another one takes the press', async ({
  app,
  screen,
}) => {
  await openScreen(app, screen, 'Pressable');
  // The section after "Nested": the whole example is then on the screen.
  await screen.scrollUntilVisible(screen.getByText('Disabled inside'));

  await screen.getByText('Inner').tap();

  // One press: the outer one, which writes on the same line, did not count.
  await expect(screen.getByText(/^Inner pressed\. 1 press in/)).toBeVisible();
});
