# 2. Read a first UI test

There is nothing to install here. The goal is to understand a test before writing one.

> `packages/kit` has no test yet. The test below was tried outside the repository, with `nitro-ui-testing-library` 0.3.0 and NitroUI 0.8.0. It needs a setup that is not in the repository yet: the presses of `nitro-ui-pressable` are detected in native code, so the tests replace it with a JavaScript version.

## The idea

A UI test does what you do by hand in the demo, in three steps:

1. **Arrange**: show the component.
2. **Act**: press, type.
3. **Assert**: is the result the right one?

## The component

`ChipGroup` shows choices. A press on a choice calls `onChange` with its value.

```tsx
<ChipGroup options={options} value="fr" onChange={setLanguage} />
```

## The test

```tsx
import { expect, mock, test } from 'bun:test';
import { render, screen, userEvent, waitFor } from 'nitro-ui-testing-library';
import { ChipGroup } from '@kit/components/chip-group';

const options = [
  { value: 'fr', label: 'French' },
  { value: 'en', label: 'English' },
] as const;

test('a press gives the value of the chip', async () => {
  // 1. Arrange
  const onChange = mock();
  await render(<ChipGroup options={options} value="fr" onChange={onChange} />);

  // 2. Act
  await userEvent.tap(screen.getByText('English'));

  // 3. Assert
  await waitFor(() => expect(onChange).toHaveBeenCalledWith('en'));
});
```

## Line by line

| Code                          | What it does                                                        |
| ----------------------------- | ------------------------------------------------------------------- |
| `mock()`                      | A fake function that remembers how it was called.                   |
| `render(...)`                 | Shows the component in memory, without a phone.                     |
| `screen.getByText('English')` | Finds the text, as a person would. Fails when it is not there.      |
| `userEvent.tap(...)`          | Presses it.                                                         |
| `waitFor(...)`                | Tries again for a short time: `Pressable` ends its animation first. |

## How to find what to test

Read the props of the component, and ask one question for each rule. For `ChipGroup`:

- Does a press on another choice give its value? That is the test above.
- Does a press on the choice that is **already selected** do nothing?
- With `deselectable`, does that same press give `null`?

One rule, one test. **Test what the component promises, not how it is written.** For example, do not test that `ChipGroup` uses `Chip` inside: that could change without breaking anything for the app.

## Your turn

Without writing code, look at `packages/kit/components/checkbox.tsx`, mostly at its props. Which rules would you test? Write your list, then compare.

<details>
<summary>An answer, to read after yours</summary>

1. A press on a box that is not checked calls `onChange(true)`.
2. A press on a checked box calls `onChange(false)`.
3. With `disabled`, a press calls nothing.

The red border of `invalid` is mostly a matter of look: a screenshot shows it better.

</details>
