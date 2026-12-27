import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@kit/components/field';
import { expect, test } from 'bun:test';
import { render, screen } from 'nitro-ui-testing-library';

test('the parts show their text', async () => {
  await render(
    <Field>
      <FieldLabel>Email</FieldLabel>
      <FieldDescription>We never share it.</FieldDescription>
      <FieldError>Enter an email.</FieldError>
    </Field>,
  );

  expect(screen.queryByText('Email')).not.toBeNull();
  expect(screen.queryByText('We never share it.')).not.toBeNull();
  expect(screen.queryByText('Enter an email.')).not.toBeNull();
});

test('a part with no text draws nothing, so it takes no gap', async () => {
  await render(
    <Field>
      <FieldLabel>{''}</FieldLabel>
      <FieldDescription>{undefined}</FieldDescription>
      <FieldError>{''}</FieldError>
    </Field>,
  );

  expect(screen.root!.children).toHaveLength(0);
});
