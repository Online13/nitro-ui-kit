import { expect } from 'e2e';
import { test } from '@e2e-dev/mobile';
import { openScreen, pressAt, scrollToTop } from './helpers';

test('a sideways drag moves the thumb to another step', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'Slider');
  await scrollToTop(device, screen, screen.getByText('Speed: 1'));

  // The drag can start on the steps, which have a text to find them by. The first ones: the next
  // example has the same steps.
  const from = (await screen.getByText('1x').first().boundingBox())!;
  const to = (await screen.getByText('2x').first().boundingBox())!;
  const y = from.y + from.height / 2;
  await screen.swipe({
    from: { x: from.x + from.width / 2, y },
    to: { x: to.x + to.width / 2, y },
    duration: 1000,
  });

  await expect(screen.getByText('Speed: 2')).toBeVisible();
});

test('an up or down drag from a Slider scrolls the screen and keeps the value', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'Slider');
  const result = screen.getByText('Speed: 1');
  await scrollToTop(device, screen, result);
  const before = (await result.boundingBox())!;
  const { height } = await device.viewport();

  const step = (await screen.getByText('1x').first().boundingBox())!;
  const x = step.x + step.width / 2;
  const y = step.y + step.height / 2;
  // Towards the middle of the screen, so that the result line stays on it.
  const distance = before.y > height / 2 ? -height / 5 : height / 5;
  await screen.swipe({
    from: { x, y },
    to: { x, y: y + distance },
    duration: 1000,
  });

  // The same text, at another height: the screen scrolled, and the value did not change.
  await expect
    .poll(async () =>
      Math.abs(((await result.boundingBox())?.y ?? before.y) - before.y),
    )
    .toBeGreaterThan(height / 10);
});

test('a press on the label of a step moves the thumb to it', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'Slider');
  await scrollToTop(device, screen, screen.getByText('Speed: 1'));

  await pressAt(screen, screen.getByText('3x').first());
  await expect(screen.getByText('Speed: 3')).toBeVisible();
});
