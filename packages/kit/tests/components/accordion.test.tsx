import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTitle,
  AccordionTrigger,
} from '@kit/components/accordion';
import { Text } from '@kit/components/text';
import { mock, expect, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';

function Section({ name, disabled }: { name: string; disabled?: boolean }) {
  return (
    <AccordionItem value={name} disabled={disabled}>
      <AccordionTrigger>
        <AccordionTitle>{`Title ${name}`}</AccordionTitle>
      </AccordionTrigger>
      <AccordionContent>
        <Text>{`Content ${name}`}</Text>
      </AccordionContent>
    </AccordionItem>
  );
}

test('a press on a closed section gives its value', async () => {
  const onChange = mock();
  await render(
    <Accordion value={null} onChange={onChange}>
      <Section name="a" />
      <Section name="b" />
    </Accordion>,
  );

  await userEvent.tap(screen.getByText('Title a'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([['a']]));
});

test('a press on the open section gives null', async () => {
  const onChange = mock();
  await render(
    <Accordion value="a" onChange={onChange}>
      <Section name="a" />
      <Section name="b" />
    </Accordion>,
  );

  await userEvent.tap(screen.getByText('Title a'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([[null]]));
});

test('with multiple, a press on a closed section adds its value', async () => {
  const onChange = mock();
  await render(
    <Accordion multiple value={['a']} onChange={onChange}>
      <Section name="a" />
      <Section name="b" />
    </Accordion>,
  );

  await userEvent.tap(screen.getByText('Title b'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([[['a', 'b']]]));
});

test('with multiple, a press on an open section removes its value', async () => {
  const onChange = mock();
  await render(
    <Accordion multiple value={['a', 'b']} onChange={onChange}>
      <Section name="a" />
      <Section name="b" />
    </Accordion>,
  );

  await userEvent.tap(screen.getByText('Title a'));

  await waitFor(() => expect(onChange.mock.calls).toEqual([[['b']]]));
});

test('only the open section shows its content', async () => {
  await render(
    <Accordion value="a" onChange={mock()}>
      <Section name="a" />
      <Section name="b" />
    </Accordion>,
  );

  expect(screen.queryByText('Content a')).not.toBeNull();
  expect(screen.queryByText('Content b')).toBeNull();
});

test('a press on a disabled section does not call onChange', async () => {
  const onChange = mock();
  await render(
    <Accordion value={null} onChange={onChange}>
      <Section name="a" disabled />
      <Section name="b" />
    </Accordion>,
  );

  await userEvent.tap(screen.getByText('Title a'));
  // onChange runs after the press animation: leave it the time to run.
  await Bun.sleep(500);

  expect(onChange).not.toHaveBeenCalled();
});
