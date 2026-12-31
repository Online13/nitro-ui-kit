# Shelfmark

Shelfmark is the example app of nitro-ui-kit. It is a book discovery app for iOS and Android, built with [NitroUI](https://nitro-ui.com) and the components of the kit.

The app has no account and no backend of its own. Every book, author and cover comes from the public [Open Library](https://openlibrary.org) catalog.

<img src="docs/shelfmark.jpg" alt="Shelfmark on iOS: the onboarding, Discover, Explore, Search, Favorites, a ranking, a book and an author" />

## Why this app exists

The kit needs a real app to prove its components. Shelfmark uses the kit the way any app does: the `nitro-ui-kit` CLI copies the components into the app, and the screens are built with them. When a screen needed a component the kit did not have, that component was added to the kit.

## What you can do

- **Discover** books to read next, with rankings such as the top rated and the most published.
- **Explore** the catalog by genre: fiction, fantasy, romance, history, science fiction, mystery, poetry and biographies.
- **Search** by title or author, then filter by subject, edition language and first publication year, and sort the results.
- **Open a book** to see its cover, rating, summary and subjects.
- **Open an author** to see their photo and bibliography.
- **Save favorites**. The device stores them, so they are still there on the next launch.

## Tour of the app

The first launch shows a short onboarding. After that, the app has four tabs.

| Tab       | Content                                                            |
| --------- | ------------------------------------------------------------------ |
| Discover  | Book rankings and a shortcut to the search.                        |
| Explore   | The genres, shown as shelves. A genre opens the list of its books. |
| Search    | The search field, the active filters and the results.              |
| Favorites | The books you saved.                                               |

Other screens open on top of the tabs:

- **Subject**: the books of one genre.
- **List**: the full list behind a "See all" link.
- **Book details** and **Author profile**.
- **Filters**: the search filters, in a sheet above Search. The sort is in the results.

The app also covers the cases where there is nothing to show: a search with no results, an empty favorites list, and a network error with a way to try again.

## Designs

The app follows 13 mockups. They are on the [`assets/shelfmark-designs`](https://github.com/Online13/nitro-ui-kit/tree/assets/shelfmark-designs/shelfmark/designs) branch.

## Out of scope

Shelfmark does not sell books and does not open them for reading. It has no account, no reviews and no reading tracking.

## Run it

From the repository root:

```bash
bun install
bun run example start
```

To run the app on iOS from Linux or Windows, see [Run Shelfmark on iOS without a Mac](NO-MAC.md).
