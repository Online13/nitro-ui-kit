# Component conventions

The rules the components of `packages/kit` follow, so that a name or a behavior learned in one component holds in the others. Read them before you write the issue or the code of a component. When a component departs from a rule, its issue says why.

## Value and callbacks

- A component is controlled: the app holds `value`, and `onChange(value)` gives the new one. It gets the value, not an event.
- A text field has `onChangeText`, as in React Native.
- `Checkbox` has `checked`. `Radio` and `Chip` have `selected` and `onPress`: they do not know the value of their group.
- A choice in a list has `options`, each one a `{ value, label }`, or parts that have a `value`.
- `multiple` turns one value into a list of values. No choice is `null`.
- Without its callback, a component only shows its value. It takes no press, and is not dimmed.
- `disabled` dims the component to `opacity.disabled`, and it takes no press.
- `invalid` gives the error look. The component draws no message: that is `FieldError`, in a `Field`.

## Names

- **Sizes**: `small`, `medium` and `large`. The default is `medium`, except for `Title`.
- **Variants**: `filled` has a background, `outline` has a border. A component adds its own names after these, as `ghost` and `link` of `Button`.
- **Icons**: `source` when the component is the icon (`Icon`, `ButtonIcon`), `icon` when it contains one (`IconButton`).
- **Insets**: a component that does not read the safe area takes it in `insetTop` or `insetBottom`.
- **Parts**: the name of the component, then the role: `Trigger`, `Content`, `Title`, `Description`, `Media`, `Actions`. The slot of the buttons is `Actions`, in the plural.
- **Types**: `<Component>Props`, `<Component>Size`, `<Component>Variant`. What a `ref` gives is a `<Component>Ref`.

## Props of the view

- A part that arranges its children takes `ViewProps`. Its `layout` and `style` are merged over the defaults: the keys of the app win.
- A component that draws its own look takes `layout`, and no `style`: its look comes from the theme.
- A text part takes the props of `Text` or `Title`, without the ones it sets.

## Layers

- A component that opens above the app is closed until `open()`, and `close()` closes it. Both are on its `ref`, or given by its trigger.
- `onShow` is called once it is open, and `onDismiss` once it is closed, after its animation.
- A hook gives its state to the components inside: `isOpen` and `close`.

## Units

- A duration in a prop is in milliseconds, as in React Native. The `motion` tokens are in seconds, as NitroUI animations.
- Every style value comes from the theme tokens.
