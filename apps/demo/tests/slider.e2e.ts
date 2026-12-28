import { expect } from 'e2e';
import { test } from '@e2e-dev/mobile';
import { openScreen } from './helpers';

test('a sideways drag moves the thumb to another step', async ({
  app,
  screen,
}) => {
  await openScreen(app, screen, 'Slider');
  await screen.scrollUntilVisible(screen.getByText('Speed: 1'));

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

test('a drag up from a Slider scrolls the screen and keeps the value', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'Slider');
  const result = screen.getByText('Speed: 1');
  await screen.scrollUntilVisible(result);
  const before = (await result.boundingBox())!;
  const { height } = await device.viewport();

  const step = (await screen.getByText('1x').first().boundingBox())!;
  const x = step.x + step.width / 2;
  const y = step.y + step.height / 2;
  await screen.swipe({
    from: { x, y },
    to: { x, y: y - height / 5 },
    duration: 500,
  });

  // The same text, higher.
  await expect
    .poll(async () => (await result.boundingBox())?.y ?? before.y)
    .toBeLessThan(before.y - height / 10);
});
