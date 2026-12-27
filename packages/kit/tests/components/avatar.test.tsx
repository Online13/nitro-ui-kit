import { Avatar, type AvatarProps } from '@kit/components/avatar';
import { expect, test } from 'bun:test';
import { render, screen } from 'nitro-ui-testing-library';

test('without a source, it shows the fallback', async () => {
  await render(<Avatar fallback="AL" />);

  expect(screen.queryByText('AL')).not.toBeNull();
});

test('with a source, it does not show the fallback', async () => {
  // The picture is native: any object stands for it.
  const source = {} as NonNullable<AvatarProps['source']>;
  await render(<Avatar source={source} fallback="AL" />);

  expect(screen.queryByText('AL')).toBeNull();
  expect(screen.root!.children).toHaveLength(1);
});
