---
name: Component
about: A kit component in packages/kit, detailed enough to implement without guessing.
title: 'feat: <Name> component'
labels: ['mobile', 'draft']
---

Part of #6.

<!-- Role: one or two sentences. What the component is for. -->

## Built on

<!-- NitroUI primitives and kit items it uses, for example `Pressable` + `Text`. -->

## Usage

```tsx
// Typical use, then the variants that matter.
```

## Props

```ts
interface NameProps {
  // One line per prop. Defaults in comments: `// default: 'primary'`.
  // The names follow docs/context/components.md.
}
```

## Tokens

<!-- Theme tokens the component reads, and what each one controls. No hard-coded style values. -->

| Token | Controls |
| ----- | -------- |
|       |          |

## Behavior and states

<!-- Layout, press feedback, animations, disabled, error, selected, dark mode. -->

-

## Registry entry

```json
{
  "name": "name",
  "type": "component",
  "title": "Name",
  "description": "One-line summary.",
  "files": [{ "path": "components/name.tsx", "type": "component" }],
  "dependencies": [],
  "registryDependencies": []
}
```

## Acceptance criteria

- [ ] `bun run typecheck` passes in `packages/kit`.
- [ ] The component has its unit tests in `packages/kit/tests`, if it has logic.
- [ ] The component has an entry in `packages/kit/registry.json`.
- [ ] Every style value comes from the theme tokens.
- [ ] The component has its screen in `apps/demo`, with each variant, size and state.
- [ ] The screen was checked on iOS and on Android, in light and in dark.
- [ ] The component has its page in the docs (`apps/docs/AGENTS.md`, "Component pages"). When it is built from parts, the top preview names its parts and containers with callouts.
- [ ]
