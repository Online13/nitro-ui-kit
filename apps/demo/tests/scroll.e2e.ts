import { expect } from 'e2e';
import { test } from '@e2e-dev/mobile';

test('a list scrolls when the drag starts on a Pressable', async ({
  app,
  screen,
}) => {
  await app.open();
  const row = screen.getByText('Button');
  const before = (await row.boundingBox())!;

  const x = before.x + before.width / 2;
  await screen.swipe({
    from: { x, y: before.y },
    to: { x, y: before.y - 600 },
    duration: 500,
  });

  // The row is still there, higher: the list moved, and the row was not pressed.
  await expect
    .poll(async () => (await row.boundingBox())?.y ?? before.y)
    .toBeLessThan(before.y - 200);
});
