import { expect } from 'e2e';
import { test } from '@e2e-dev/mobile';
import { openScreen, scrollToTop } from './helpers';

test('a press on the field opens the keyboard, which types in it', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'Input');

  const field = screen.getByPlaceholder('Type something');
  await field.tap();
  await expect.poll(() => device.isKeyboardShown()).toBe(true);

  await field.pressSequentially('Ada');
  await expect(screen.getByText('Value: "Ada"')).toBeVisible();
});

test('focus() opens the keyboard, and blur() closes it', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'Input');
  const blur = screen.getByText('blur()');
  await screen.scrollUntilVisible(blur);
  await expect.poll(() => device.isKeyboardShown()).toBe(false);

  await screen.getByText('focus()').tap();
  await expect.poll(() => device.isKeyboardShown()).toBe(true);

  // The keyboard can cover the button. The scroll must not close it: that is for blur().
  await scrollToTop(device, screen, blur);
  expect(await device.isKeyboardShown()).toBe(true);
  await blur.tap();
  await expect.poll(() => device.isKeyboardShown()).toBe(false);
});

test('an edit that the app rejects does not stay in the field', async ({
  app,
  device,
  screen,
}) => {
  await openScreen(app, screen, 'Input');
  const empty = screen.getByPlaceholder('Year');
  await scrollToTop(device, screen, empty);
  // Once it has text, Android no longer gives the placeholder: the field is found by its value.
  const field = (value: string) => screen.getByDisplayValue(value);

  await empty.pressSequentially('1883');
  await expect(field('1883')).toBeVisible();
  await field('1883').pressSequentially('a');
  await expect(field('1883')).toBeVisible();

  // The field still takes the next edit. With the "a" still in it, this one would be rejected too.
  await field('1883').pressSequentially('5');
  await expect(field('18835')).toBeVisible();
  await expect(screen.getByText('Year: "18835"')).toBeVisible();
});
