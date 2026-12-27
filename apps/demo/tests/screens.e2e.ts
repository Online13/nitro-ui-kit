import { expect } from 'e2e';
import { test } from '@e2e-dev/mobile';
import { catalog } from '../src/features/catalog/utils/catalog';
import { openScreen } from './helpers';

// One test per row of Home: the screen of a new component is tested with no change here.
for (const { title, description } of catalog.flatMap((s) => s.entries)) {
  test(`the ${title} screen opens`, async ({ app, screen }) => {
    await openScreen(app, screen, title);

    // The description is only in Home: Home is gone, and the bar has the component name.
    await expect(screen.getByText(description)).toBeHidden();
    await expect(screen.getByText(title).first()).toBeVisible();
  });
}
