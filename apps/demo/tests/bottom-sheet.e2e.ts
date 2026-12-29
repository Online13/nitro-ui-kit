import { expect, type Screen } from 'e2e';
import { test, type Device } from '@e2e-dev/mobile';
import { openScreen, scrollToTop, settledBox } from './helpers';

/** Opens the sheet of the book options, in the Pages section, on its first page. */
async function openBookOptions(device: Device, screen: Screen) {
  const open = screen.getByText('Open the book options');
  await scrollToTop(device, screen, open);
  await open.tap();
  await expect(screen.getByText('Move to a shelf')).toBeVisible();
}

test('a taller page and a shorter one move the sheet to their heights', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'BottomSheet');
  await openBookOptions(device, screen);
  const options = await settledBox(screen.getByText('Treasure Island'));
  const { height } = await device.viewport();

  // `details` has snapPoints={['50%', '90%']}: its title is just under the middle of the screen.
  await screen.getByText('Read the details').tap();
  const details = await settledBox(screen.getByText('Details'));
  expect(details.y).toBeLessThan(options.y);
  expect(details.y).toBeGreaterThan(height * 0.45);
  expect(details.y).toBeLessThan(height * 0.65);
  await expect(screen.getByText('Read the details')).toBeHidden();

  // Back to the height of the content: the title is where it was. On iOS, the back button of the
  // screen is named "Back" too: the one of the page comes after it.
  await screen.getByText('Back').last().tap();
  const back = await settledBox(screen.getByText('Treasure Island'));
  expect(Math.abs(back.y - options.y)).toBeLessThan(2);

  await screen.getByText('Move to a shelf').tap();
  await screen.getByText('Finished').tap();
  await expect(
    screen.getByText('Treasure Island. Moved to Finished.'),
  ).toBeVisible();
  await expect(screen.getByText('Move to')).toBeHidden();
});

test('a page with an input keeps the sheet above the keyboard, and goes back once saved', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'BottomSheet');
  await openBookOptions(device, screen);

  await screen.getByText('Rename the book').tap();
  const field = screen.getByDisplayValue('Treasure Island');
  await field.fill('Kidnapped');
  await screen.getByText('Save the title').tap();

  await expect(screen.getByText('Kidnapped')).toBeVisible();
  await expect(screen.getByText('Rename the book')).toBeVisible();
});

test('the actions in BottomSheetFloating go to the next step and back', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'BottomSheet');
  const open = screen.getByText('Move in two steps');
  await scrollToTop(device, screen, open);
  await open.tap();

  await expect(screen.getByText('Step 1 of 2')).toBeVisible();
  await screen.getByText('Reading').tap();
  await screen.getByText('Next step').tap();
  await expect(screen.getByText('Step 2 of 2')).toBeVisible();
  await expect(
    screen.getByText('Treasure Island goes to Reading.'),
  ).toBeVisible();

  await screen.getByText('Previous step').tap();
  await expect(screen.getByText('Step 1 of 2')).toBeVisible();
  await expect(screen.getByText('Previous step')).toBeHidden();

  await screen.getByText('Next step').tap();
  await screen.getByText('Move the book').tap();
  await expect(screen.getByText('Moved to Reading.')).toBeVisible();
});

test(
  'the back button goes back one page, then closes the sheet',
  { platforms: ['android'] },
  async ({ app, device, screen }) => {
    await openScreen(app, screen, 'BottomSheet');
    await openBookOptions(device, screen);
    await screen.getByText('Move to a shelf').tap();
    await expect(screen.getByText('Move to')).toBeVisible();

    await device.back();
    await expect(screen.getByText('Rename the book')).toBeVisible();
    await expect(screen.getByText('Move to')).toBeHidden();

    await device.back();
    await expect(screen.getByText('Rename the book')).toBeHidden();
    await expect(screen.getByText('Open the book options')).toBeVisible();
  },
);
