import { expect } from 'e2e';
import { test } from '@e2e-dev/mobile';
import { catalog } from '../src/features/catalog/utils/catalog';

// One test per section of Home: the screen of a new component is tested with no change here. The
// app starts once per section, and Home keeps its scroll position from one screen to the next.
for (const section of catalog) {
  test(
    `the ${section.title} screens open`,
    { timeout: 240_000 },
    async ({ app, screen }) => {
      await app.open();
      for (const { title, description } of section.entries) {
        // The description is only in Home, and it is the last line of the row.
        const row = screen.getByText(description);
        await screen.scrollUntilVisible(row);
        await row.tap();
        // The first one is in the bar.
        const barTitle = screen.getByText(title).first();
        await expect(row).toBeHidden();
        await expect(barTitle).toBeVisible();

        // The back button of the bar is an icon with no name, at the left of the title.
        const bar = (await barTitle.boundingBox())!;
        await screen.tapAt({ x: bar.x * 0.6, y: bar.y + bar.height / 2 });
        await expect(row).toBeVisible();
      }
    },
  );
}
