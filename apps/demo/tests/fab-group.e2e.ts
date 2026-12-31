import { expect, type Screen } from 'e2e';
import { test } from '@e2e-dev/mobile';
import { openScreen, settledBox } from './helpers';

/** Opens the FabGroup of the screen, the one with the text "Add a book", and waits for its actions. */
async function openGroup(screen: Screen) {
  await screen.getByText('Add a book').tap();
  await expect(screen.getByText('Add by hand')).toBeVisible();
}

test('the open group draws its button over the button of the screen, and its actions above it', async ({
  app,
  screen,
}) => {
  await openScreen(app, screen, 'FabGroup');
  const button = await settledBox(screen.getByText('Add a book'));
  await openGroup(screen);

  // The button of the screen stays under the backdrop: its copy in the layer is at the same place.
  const copy = await settledBox(screen.getByText('Add a book').last());
  expect(Math.abs(copy.x - button.x)).toBeLessThan(2);
  expect(Math.abs(copy.y - button.y)).toBeLessThan(2);

  // The first action is next to the button, the next ones go up, all on the right side.
  const first = await settledBox(screen.getByText('Add by hand'));
  const second = await settledBox(screen.getByText('Search online'));
  expect(first.y).toBeLessThan(copy.y);
  expect(second.y).toBeLessThan(first.y);
  expect(first.x + first.width).toBeLessThan(button.x + button.width);
});

test('a press on an action closes the group and calls its onPress', async ({
  app,
  screen,
}) => {
  await openScreen(app, screen, 'FabGroup');
  await openGroup(screen);

  await screen.getByText('Search online').tap();
  await expect(screen.getByText('Add by hand')).toBeHidden();
  const result = screen.getByText(
    'Search online pressed. 1 press in this example.',
  );
  await screen.scrollUntilVisible(result, { timeout: 90_000 });
  await expect(result).toBeVisible();
});

test('a press on the backdrop or on the button closes the group', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'FabGroup');
  await openGroup(screen);

  // Above the actions, in the top part of the screen.
  const { width, height } = await device.viewport();
  await screen.tapAt({ x: width / 2, y: height * 0.2 });
  await expect(screen.getByText('Add by hand')).toBeHidden();

  await openGroup(screen);
  await screen.getByText('Add a book').last().tap();
  await expect(screen.getByText('Add by hand')).toBeHidden();
  await expect(screen.getByText('Add a book')).toBeVisible();
});

test(
  'the back button closes the group, and does not leave the screen',
  { platforms: ['android'] },
  async ({ app, device, screen }) => {
    await openScreen(app, screen, 'FabGroup');
    await openGroup(screen);

    await device.back();
    await expect(screen.getByText('Add by hand')).toBeHidden();
    await expect(screen.getByText('Add a book')).toBeVisible();
  },
);
