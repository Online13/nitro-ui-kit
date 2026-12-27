import { Tabs, TabsContent, TabsList, TabsTrigger } from '@kit/components/tabs';
import { Text } from '@kit/components/text';
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { tapAndWait } from '../helpers';

/** Two tabs, `a` and `b`. `a` is selected. */
function Example({
  onChange = () => {},
  disabled,
}: {
  onChange?: (value: string) => void;
  /** Disables the tab `b`. */
  disabled?: boolean;
}) {
  return (
    <Tabs value="a" onChange={onChange}>
      <TabsList>
        <TabsTrigger value="a">Tab a</TabsTrigger>
        <TabsTrigger value="b" disabled={disabled}>
          Tab b
        </TabsTrigger>
      </TabsList>
      <TabsContent value="a">
        <Text>Panel a</Text>
      </TabsContent>
      <TabsContent value="b">
        <Text>Panel b</Text>
      </TabsContent>
    </Tabs>
  );
}

test('a press on another tab gives its value', async () => {
  const onChange = mock();
  await render(<Example onChange={onChange} />);

  await userEvent.tap(screen.getByText('Tab b'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([['b']]));
});

test('a press on the selected tab does nothing', async () => {
  const onChange = mock();
  await render(<Example onChange={onChange} />);

  await tapAndWait(screen.getByText('Tab a'));

  expect(onChange).not.toHaveBeenCalled();
});

test('a press on a disabled tab does nothing', async () => {
  const onChange = mock();
  await render(<Example onChange={onChange} disabled />);

  await tapAndWait(screen.getByText('Tab b'));

  expect(onChange).not.toHaveBeenCalled();
});

test('only the panel of the selected tab is shown', async () => {
  await render(<Example />);

  expect(screen.queryByText('Panel a')).not.toBeNull();
  expect(screen.queryByText('Panel b')).toBeNull();
});
