import { expect } from 'e2e';
import { test } from '@e2e-dev/mobile';
import { openScreen } from './helpers';

for (const container of ['SelectMenu', 'SelectSheet']) {
  test(`a choice in a ${container} changes the value and closes the list`, async ({
    app,
    screen,
  }) => {
    await openScreen(app, screen, 'Select');
    // The first one is the control of the playground, the next one a label.
    await screen.getByText(container).first().tap();
    await expect(screen.getByText('value: null')).toBeVisible();

    await screen.getByText('Choose').tap();
    await expect(screen.getByText('Adventure')).toBeVisible();
    await screen.getByText('Mystery').tap();

    await expect(screen.getByText('value: "Mystery"')).toBeVisible();
    await expect(screen.getByText('Adventure')).toBeHidden();
  });
}
