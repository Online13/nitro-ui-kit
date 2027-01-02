# Fumadocs

This site is built with [Fumadocs](https://fumadocs.dev) on Astro. The APIs and conventions of Fumadocs may differ from your training data, so check its docs for the task at hand:

- Writing pages: https://fumadocs.dev/docs/astro/markdown.md
- Organizing pages and folders: https://fumadocs.dev/docs/astro/page-conventions.md
- Customizing the UI: https://fumadocs.dev/docs/astro/guides/customize-ui.md
- Changing the theme and colors: https://fumadocs.dev/docs/ui/theme.md
- Upgrading Fumadocs: https://fumadocs.dev/docs/astro/upgrade.md
- Other tasks: https://fumadocs.dev/llms.txt lists every docs page.

# Kit theme values

`src/lib/kit-theme.ts` holds the values of the kit theme (`packages/kit/theme/theme.ts`): the palette, the color tokens as palette entries, and the constant tokens. The Theming pages and the previews read it. The docs don't import the kit source: when the theme changes, update this file, and the code blocks of the Theming pages that quote `theme.ts`.

The site's own colors are the `--color-fd-*` variables of `src/styles/global.css`. They are not kit colors: keep the two apart.

The two color schemes of the site share its layout and its type. The cards of the landing page figures (stack, registry, agent) and the editor of its Theming section are dark in both, with no ground around them: in light, `src/styles/home-light.css` gives them the colors of the dark theme, under `html:not(.dark)`: its rules only paint, and never reach dark or the docs. When a color of `.dark` changes in `global.css`, update it there too. When `--color-fd-background` changes, update `theme-color` in `src/layouts/Layout.astro`.

# Christmas theme

In November and December, the theme select offers a Christmas theme. In December it is on by default, until the reader picks another theme. It goes over the light or dark theme of the reader. The `D` key goes through Light, Dark and Christmas (`src/components/theme-key.tsx`). The mark wears a hat. The landing page has a red accent, snow, pine green grounds, and a drawing in each section. The docs keep their colors: they get a string of lights, gifts at the end of a page, and their ASCII decorations become a tree and balls. The choice and its months are in `src/lib/season.ts`. The script of `src/layouts/Layout.astro` sets `data-season="christmas"` on `<html>` from that choice and the date of the reader, so no deployment starts or ends it. Every style is in `src/styles/christmas.css`, under that attribute. The snow is `src/components/christmas-snow.astro`, the drawings are in `src/components/christmas-decor.tsx`, and the string of lights in `src/components/christmas-lights.tsx`. A decoration moves when it is touched: `src/lib/christmas-play.ts` sets `data-playing` on it until its animations end, and `src/styles/christmas-play.css` holds the animations, whose names start with `play-`. Each decoration has its own, made of several parts that move at different times. To see it in another month, set the attribute in the browser. When an accent or a ground of the landing page changes in `global.css`, check it there too.

# Site UI

When an interaction of the site is obvious, such as the light / dark toggle of the previews, show an icon for it, not a word. The site has no icon package: draw the icon as inline SVG with `currentColor` and `aria-hidden`, and give its button an accessible name (`aria-label`) and a `title`.

# New tag

`status: new` puts a "New" tag in the navigation, on the one entry that is new:

- A new page: in its frontmatter. The tag is on its link in the sidebar.
- A new tab, a folder with `"root": true`: `"status": "new"` in its `meta.json`. The tag is on the tab. Its pages don't take one.

The tag does not go away by itself. When you add one, remove those of the previous additions that are already in a release. It is not for a page that only changed. `src/lib/status.tsx` reads the status and draws the tag, and `new` is the only value `src/content.config.ts` accepts.

# SEO

Every SEO tag of a page (title, description, canonical URL, Open Graph, Twitter, `robots`, JSON-LD) is built in `src/lib/seo.ts` and written by `src/components/seo.astro`, which `src/layouts/Layout.astro` renders. Do not write such a tag in a page or in the layout.

- A page passes to `Layout` only what is its own, the `PageSeo` props: `title` (without the site name), `description`, `image`, `type`, `noindex`, `breadcrumbs`. The rest comes from the site values of `seo.ts`: the home page passes nothing.
- The absolute URLs are built from `site` in `astro.config.mjs`. A canonical URL has no trailing slash, as Cloudflare serves the pages.
- The images of the link previews are JPEG, 1200 x 630, drawn by `src/lib/og.tsx`: one per docs page (`/og/docs/<slug>/image.jpg`), and `/og/image.jpg` for the pages with no image of their own. They look like the site in dark: its colors, a row of its ASCII bricks, its mark and its type. When the look of the site changes, update them. The image of the site repeats the title and the primary button of the landing page. Each one must stay under 500 KB, or WhatsApp shows no preview: this is why they are not PNG.
- The icons of the site are in `public`: `favicon.svg`, and the PNG and ICO files for what does not read SVG (`favicon.ico`, `favicon-32x32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`). The PNG and ICO files show the mark of `src/components/logo.tsx` in white on the background color of the site. `public/site.webmanifest` lists them. `src/layouts/Layout.astro` links the icons and the manifest, and sets `theme-color`. When the mark changes, draw them again.
- `@astrojs/sitemap` writes `sitemap-index.xml` (set in `astro.config.mjs`), and `src/pages/robots.txt.ts` points to it. A page with `noindex` must also be filtered out of the sitemap there.

# Registry pages

The Registry tab (`content/docs/registry/`) documents the registry format, the build script and how the CLI reads a registry. Its source of truth is the code in `packages/registry` (`schema.ts`, `build.ts`, `build-registry.ts`, `resolve.ts`, `imports.ts`): when that code changes, update these pages. Do not document what the code does not do yet.

# Agent page

The Agent tab (`content/docs/agent/`) quotes the block that `nitro-ui-kit init` writes in `AGENTS.md`. Its source of truth is `agentsBlock` in `packages/registry/src/agents.ts`: when that text changes, update the page.

# Code blocks

- Terminal commands use the `npm` language, not `bash`: the block then has one tab per package manager (npm, pnpm, yarn, bun), each with a copy button. Write the command for npm (`npx nitro-ui-kit add button`).
- A command that is not a package manager command (`git clone`, a `bun run` script of this repository) uses `bash`: its four tabs would all show the same text.
- One command per block. Two commands that run one after the other go in two blocks.
- A tree of files in a page is a `<FileTree>` (`src/components/file-tree.tsx`), not a code block: its `tree` prop is the text of the tree, two spaces per level and a `/` after a folder, with every line indented by four spaces. The outputs of the CLI stay in code blocks.
- Code is colored with the default VS Code themes (`light-plus`, `dark-plus`), set in `astro.config.mjs`.

# Component pages

Every component page follows the same template. The [Components introduction](<content/docs/(components)/components/index.mdx>) lists the names of every component page, in the sections of the sidebar, set in two or three columns: a `<ComponentColumns>` around the page, and in it one `<ComponentSection>` per section (both in `src/components/component-columns.tsx`), with a `##` heading and a Markdown list of links, with the name only: no description, no image. Add a new page to it: a line `- [<Component>](/docs/components/<name>)` in the list of its section, at the place it has in `meta.json`. Keep the blank lines around the heading and the list inside `<ComponentSection>`: without them, MDX does not read them as Markdown. The Markdown output of the page (`.md` routes, `llms-full.txt`) keeps the list as it is. Add the component to the Components list of the [Roadmap](<content/docs/(get-started)/roadmap.mdx>) too, checked, in alphabetical order, inside its `<TaskGrid>` (`src/components/task-grid.tsx`), with the blank lines around the list kept as well.

- File: `content/docs/(components)/components/<name>.mdx`, where `<name>` is the registry item name (`button`, `base-text`). URL: `/docs/components/<name>`.
- Sidebar: add `<name>` to `pages` in `content/docs/(components)/components/meta.json`, under its section: `---Core---` for the bases other components are built on (`pressable`, `layer`, `base-text`), then one section per kind of component: `---Typography---`, `---Actions---`, `---Forms---`, `---Display---`, `---Layout---`, `---Feedback---` and `---Overlays---`, for what opens above the screen. Use the same sections and order in the grid of the introduction. A page left out of `pages` does not show in the sidebar.
- Package page: `layer` documents an npm package of this repository, `nitro-ui-layer`, not a kit item. Its page follows the same template, with `npm install <package>` in Installation. Its source of truth is the code in `packages/layer`: when its API or its behavior changes, update the page with its README.
- Content: from the final body of the component issue. Do not document a prop or a behavior the issue doesn't have.

````mdx
---
title: <Component>
description: <One sentence: what the component is for.>
---

<PhonePreview frame="none">
  <div className="kit-body" data-align="center">
    {/* the component alone, with a kit-touch that taps it, and callouts when it is built from parts */}
  </div>
</PhonePreview>

## Installation

```npm
npx nitro-ui-kit add <name>
```

Also copies: `<item>`, `<item>`.

## Usage

```tsx
import { <Component> } from '../components/ui/<name>';
```

## Use cases

### <Use case>

<One or two sentences: what the use case is for.>

<PhonePreview>
  <div className="kit-body">{/* the mockup of the use case */}</div>
</PhonePreview>

```tsx
// The code of what the preview shows.
```

## Props

| Prop     | Type     | Default   | Description     |
| -------- | -------- | --------- | --------------- |
| `<prop>` | `<type>` | `<value>` | <What it does.> |

## Related

- [<Component>](/docs/components/<name>)
````

- **Preview**: `PhonePreview` (`src/components/preview/phone-preview.tsx`) draws a phone frame with a light / dark toggle: two buttons, a sun and a moon icon, each with an `aria-label` and a `title`. The scheme is one choice for every preview of the site: a press on one toggle changes them all, and the choice is saved in the browser and read by the next pages and the other tabs. It starts in light, and is apart from the scheme of the site (`src/lib/preview-scheme.ts`). When the mockup has callouts, the toolbar also has a button that hides and shows them (`data-callouts="off"` on the preview): nothing to add in the page. Props: `view` (`top`, `bottom` or `full`, default `top`), `align` (`start`, `center`, `end`) and `frame` (`phone` by default; `none` draws the mockup with no phone, centered, at full size, on the screen background (`background` of the chosen scheme), which fills the card under the toolbar). Its content is HTML with the `kit-*` classes of `src/styles/preview.css`, in points. MDX uses `className`, not `class`. The top preview has no phone (`frame="none"`): it shows the component alone, centered, with nothing else around it: one or two instances with a few variants, as the kit draws them by default. A touch indicator (`kit-touch`) taps them in a loop to show what they do. Show only what the component does: no effect it does not have, such as a ripple, a glow or a color change on press. The page of a component built from parts, one that exports several components, names its parts and its containers with callouts in this preview (see Preview CSS): they are part of the page, as the props table is. Realistic app screens belong to the use cases. The tables and text under the preview describe the variants.
- **Wall of the landing page**: a brick of the wall (`src/components/home-hero.astro`) is the top preview of the component page, read from its MDX file at build time by `src/lib/component-demos.ts`, with no toolbar and no callouts. The bricks are listed in `rows`: a new component is added there by hand. Every brick has one size: a component too tall for it takes a `zoom`. The grounds follow the rule in the comment above `rows`: two dark bricks per row, evenly spaced, and one orange brick on the whole wall. No other color, gradient or glow. When its demo starts closed, then opens (`menu`, `bottom-sheet`), add it to the list in the script of the hero. `component-demos.ts` turns the JSX of the preview into HTML with a few replacements: a preview on the wall uses plain HTML, `className` and `style={{ ... }}` with strings and numbers only.
- **First figure of the landing page**: `src/components/home-stack.astro` plays `nitro-ui-kit add` in a loop, one scene per component of its `scenes`. What each scene adds and the code it shows are read from `packages/kit` at build time by `src/lib/home-scenes.ts`: nothing to update when a component changes. Choose short components that use others, with 10 items at most, the slots a phone shows.
- **Theming section of the landing page**: `src/components/home-themes.astro` shows a phone next to the `theme.ts` that draws it. Its four screens, in `src/components/home-theme-screens.astro`, are those of Shelfmark (`apps/example/src/screens`). The themes are in `src/lib/home-themes.ts`, each one a look that Shelfmark, an app about books, could have: everything that changes on the screen is in the code shown, so a theme has only values the kit `theme.ts` accepts. A font is one file per face, in `src/assets/home-fonts`. When the keys of the kit theme or those screens change, update them. `src/theme-gallery` is not used by the site: it keeps nine invented apps with their themes, for later.
- **Registry section of the landing page**: its figure, in `src/components/home-figure.astro`, shows the `acme/ui` repository of `content/docs/registry/github.mdx`, and the files that `add` writes in an app. It does not move: the first figure already plays an `add`. When the example of that page or the folders change, update it.
- **Installation**: the `nitro-ui-kit add` command, in an `npm` code block, then every kit item it also copies (its `registryDependencies`, and theirs). The theme is not listed: `nitro-ui-kit init` adds it.
- **Usage**: one or more code examples. The import path depends on the app: write it relative to a screen in `src/`.
- **Use cases**: what to do with the component, where Usage shows how to call it. Each use case is an `###` heading, one or two sentences, a `PhonePreview` of it in a realistic screen, then the `tsx` code of what the preview shows. Use `view="top"` (367 points of viewport) or `view="bottom"` (426) to keep the page short, and make the content fit without cutting an element in half.
- **Props**: a Markdown table written by hand, with `Prop`, `Type`, `Default` and `Description` columns. Escape `|` in types as `\|`.
- **Related**: the components it is built on or often used with.

A picture in a preview is a real image, not a flat color or a gradient: `<img className="kit-picture" src="..." alt="" />` in the box that sizes it. Use the public domain book covers of `public/covers` (copied from the Shelfmark example app) and the DiceBear portraits of `public/avatars`. Each folder has a `SOURCES.md`. In a `CardMedia`, the image takes the `kit-card-image` class.

## Preview CSS

`src/styles/preview.css` has the frame and the classes every component shares. The docs pages set the kit theme as CSS variables on the previews (`src/components/preview/variables.ts`), for the scheme of the toggle. The scheme is `data-preview-scheme` on `<html>`, set by the script of `src/layouts/Layout.astro` before the first paint. The pages are built in light: what depends on the scheme must be in CSS, or it flashes. The variables cover the colors; for the rest, such as another image in dark, write `@variant kit-dark { ... }` or `@variant kit-light { ... }` in the rule. The variables:

| Variable                                        | Example                           |
| ----------------------------------------------- | --------------------------------- |
| `--kit-palette-<entry>`                         | `--kit-palette-gray-900`          |
| `--kit-color-<token>`                           | `--kit-color-on-primary`          |
| `--kit-shadow`                                  | `shadow` as a CSS `box-shadow`    |
| `--kit-spacing-<key>`                           | `--kit-spacing-md` (`12px`)       |
| `--kit-radius-<key>`                            | `--kit-radius-sm` (`12px`)        |
| `--kit-radius-control`                          | `radius.control(height)` (`12px`) |
| `--kit-size-<key>`                              | `--kit-size-hit-target`           |
| `--kit-opacity-<key>`                           | `--kit-opacity-disabled` (`0.4`)  |
| `--kit-motion-<key>`                            | `--kit-motion-pulse` (`0.8`)      |
| `--kit-type-<variant>-size`, `-line`, `-weight` | `--kit-type-body-strong-size`     |

Shared classes: `kit-body` (screen padding, `data-safe-area="bottom"` for the 34 point bottom safe area above the home indicator), `kit-stack` and `kit-row` (with `data-gap` set to a `spacing` key, `data-wrap`, `data-justify="between"` or `"end"`; `data-align="center"` on `kit-body` and `kit-stack` centers the children), `kit-grow`, `kit-fill`, `kit-surface` (`data-padding="lg"` for a card), `kit-separator`, one `kit-type-<variant>` class per typography variant, and `data-text-color` with a `BaseText` color name.

Touch indicator: `kit-touch-area` is the box the indicator moves in (`position: relative`). Put the component and one `kit-touch` in it (`aria-hidden`). `kit-touch` is a 30 point translucent circle drawn from `--kit-color-text`, centered on its `left` and `top`. It is hidden until a page shows it, and with `prefers-reduced-motion: reduce`. The page animates it with its own keyframes, in the section of its component: `left` and `top` to move it, `opacity` to show it, `scale` (0.85) while it touches. The component states it drives (press scale, loading) run on the same loop, so they stay in sync. Lay out the component so that the indicator points are known from the box (centered, equal columns); when they depend on text widths, read them with anchor positioning, as the ChipGroup section does. Derive the timings of the component from the `--kit-motion-*` variables. With reduced motion, stop the loop and show the idle state. The Button section (`kit-button-demo`) is the model.

Typing: the "Typing" section of `preview.css` types a text in a field, letter by letter, with its caret. In the field, a `kit-typing` box holds a `kit-typed-placeholder`, then `<TypedText text="..." />` (`src/components/preview/typed-text.tsx`). The page animates `--kit-typed`, the number of letters shown, and `--kit-focused`, which shows the caret, on a box around them. What depends on the text (a count, an error, a button that becomes active) reads `--kit-typed` too, with the condition of the code shown. The Textarea section (`kit-textarea-glaze`) is the model.

Messages: the "Messages" section of `preview.css` brings a toast or a snackbar over a screen, and takes it away, as the components do. Put `kit-message-loop` on the box of the screen, with `--kit-message-loop`, its length in seconds, and `kit-message` around the message, with `--in` and `--out` in seconds and `--slide`. The use cases of the Toast page are the model.

Callouts name the parts of a component in a top preview: a legend with the name of the part as written in code (`FieldLabel`), and a straight horizontal hairline that ends with a dot on the part: no arrowhead, no turn, and no legend moved off the height of its point. The pages of Field, Button, Fab, Item, Card, AppBar, SectionHeader, StateView, Tabs, Accordion, Menu, ContextMenu, Dialog, BottomSheet, Layer and Select have them. A component with a single export has none: there is nothing to name. Name every part the component is made of, the parts that are other components included (the `Input` in a `Field`), and the containers: the root component (`Card`) and the parts with no box of their own (`CardContent`, `ItemContent`). In place of `kit-body`, put a `kit-callouts` in the `PhonePreview`, then a `kit-callouts-figure` with the page's own class: the component first, then one `<span className="kit-callout" data-callout="1" data-side="start"><span className="kit-callout-label">FieldLabel</span></span>` per part, numbered from 1 in the order of the code, a container before its parts, with `data-side="start"` or `"end"` for the side of the legend. Give the element the callout names `data-callout-part` with the same number: hovering the legend, its line or its marker draws a dashed outline around that element, and the callout, in `accent` (only where the pointer can hover; the figure reads the hovered callout with `:has()`, for the callouts 1 to 10). A container also takes `data-callout-container`: a dashed outline in the line color draws its box at rest, and its callout ends on the outline. `data-callout-container="root"` sets the outline further out (`spacing.sm`, not `spacing.xs`), for a root that shares an edge with an inner container, so the two stay apart; leave it out where the outlines of two containers would meet (the `Item` and the `ItemGroup` of the Item page). An outline changes no layout and follows the scale of a pressed element; an `overflow: hidden` ancestor clips it, so keep the named element inside its padding. A part can be named on any instance of the preview, where a straight line reaches it without crossing another part (the `ButtonText` of the `ghost` button, the `ItemTitle` of an item with no media). Put text parts on the start side: the line ends before their text, in the middle of the padding (Field), or a `spacing.xs` before it when the part has no padding (SectionHeader, Card). In the section of its component, the page sets the point of each callout from the top left corner of the component, from the `--kit-*` variables, as the points of a touch indicator: `--kit-callout-x` and `--kit-callout-y`. A legend sits at the height of its point, so two points on the same side must be at least a legend line (16) apart; move one to the other side or drop it. When a point depends on a text width (a centered part) or on a reflow, read it with anchor positioning: `anchor-name` on the part, `anchor()` in `--kit-callout-y`, and for the x of a start callout `width: auto` with `right: anchor(...)`, as anchor positioning does not work in `width`; hide the callouts where it is not supported (Button, StateView). The Field section (`kit-field-callouts`) is the model. Where the preview is at least 704 wide inside its padding, the legends sit beside the component; on a narrower preview, such as a phone, a numbered marker sits before each part and the legends are listed under the component, two per row. The legends fit beside a component up to 320 wide with legends up to 24 characters, or 393 wide with 16. Two options on `kit-callouts-figure` adapt the narrow layout: `data-markers="sides"` puts the markers of the `end` callouts after the component, for parts side by side at one height (their markers would overlap before it), and `data-legends="long"` lists one legend per row, for legends over 16 characters.

Callouts and a touch indicator share a top preview, and the indicator runs as before: its loop, its points and the states it drives do not change for the callouts. The callouts keep out of its way: no line, dot or legend where the indicator passes, taps or rests. The indicators tap the middle of a part and rest beside the end side of the component, so put the legends on the start side, and an end legend only at a height the indicator does not reach outside the component; name a part on an instance it does not tap, or on the edge of the part, away from the middle it taps. Write in the section comment why the indicator crosses no callout, and check frames along the loop. A callout can follow a state the indicator drives: the `ButtonIcon` and `ButtonSpinner` callouts show in turn, with the keyframes of the two states of the button.

`kit-button` scales to `--kit-motion-press-scale` while pressed (`:active`), in every preview, as every `Button` is built on `Pressable`.

A component page adds the classes of its component at the end of `preview.css`, under a comment with the component name, named `kit-<component>` (`kit-button`, with `data-*` attributes for variants and states). They read only `--kit-*` variables: no color value, and no `--color-fd-*`.
