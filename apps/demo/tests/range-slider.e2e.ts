import { expect, type Screen } from 'e2e';
import { test } from '@e2e-dev/mobile';
import { openScreen, pressAt, scrollToTop } from './helpers';

/** Drags from one step of the list of sizes to another one. */
async function dragStep(screen: Screen, from: string, to: string) {
  // The drag can start on the steps, which have a text to find them by. The first ones: the example
  // without thumbs has the same steps.
  const start = (await screen.getByText(from).first().boundingBox())!;
  const end = (await screen.getByText(to).first().boundingBox())!;
  const y = start.y + start.height / 2;
  await screen.swipe({
    from: { x: start.x + start.width / 2, y },
    to: { x: end.x + end.width / 2, y },
    duration: 1000,
  });
}

test('a sideways drag moves the nearest thumb, and the thumbs do not cross', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'RangeSlider');
  await scrollToTop(device, screen, screen.getByText('Sizes: s to l'));

  await dragStep(screen, 'S', 'XS');
  await expect(screen.getByText('Sizes: xs to l')).toBeVisible();

  await dragStep(screen, 'L', 'XL');
  await expect(screen.getByText('Sizes: xs to xl')).toBeVisible();

  await dragStep(screen, 'XL', 'S');
  await expect(screen.getByText('Sizes: xs to s')).toBeVisible();

  // The low thumb stops at the high one.
  await dragStep(screen, 'XS', 'L');
  await expect(screen.getByText('Sizes: s to s')).toBeVisible();

  // Both at the same place: to the right, the high one moves.
  await dragStep(screen, 'S', 'L');
  await expect(screen.getByText('Sizes: s to l')).toBeVisible();
});

test('an up or down drag from a RangeSlider scrolls the screen and keeps the values', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'RangeSlider');
  const result = screen.getByText('Sizes: s to l');
  await scrollToTop(device, screen, result);
  const before = (await result.boundingBox())!;
  const { height } = await device.viewport();

  const step = (await screen.getByText('S').first().boundingBox())!;
  const x = step.x + step.width / 2;
  const y = step.y + step.height / 2;
  // Towards the middle of the screen, so that the result line stays on it.
  const distance = before.y > height / 2 ? -height / 5 : height / 5;
  await screen.swipe({
    from: { x, y },
    to: { x, y: y + distance },
    duration: 1000,
  });

  // The same text, at another height: the screen scrolled, and the values did not change.
  await expect
    .poll(async () =>
      Math.abs(((await result.boundingBox())?.y ?? before.y) - before.y),
    )
    .toBeGreaterThan(height / 10);
});

test('a press on the label of a step moves the nearest thumb to it', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'RangeSlider');
  await scrollToTop(device, screen, screen.getByText('Sizes: s to l'));

  await pressAt(screen, screen.getByText('XL').first());
  await expect(screen.getByText('Sizes: s to xl')).toBeVisible();

  await pressAt(screen, screen.getByText('XS').first());
  await expect(screen.getByText('Sizes: xs to xl')).toBeVisible();
});
