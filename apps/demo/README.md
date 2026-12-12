# Shelfmark

Shelfmark is the demo app of nitro-ui-kit. It is a book discovery app for iOS and Android, built with [NitroUI](https://nitro-ui.com) and the components of the kit.

The app has no account and no backend of its own. Every book, author and cover comes from the public [Open Library](https://openlibrary.org) catalog.

<!-- TODO: add the app screenshot -->
<img src="" alt="Shelfmark" />

## Why this app exists

The kit needs a real app to prove its components. Shelfmark uses the kit the way any app does: the `nui-kit` CLI copies the components into the app, and the screens are built with them. When a screen needed a component the kit did not have, that component was added to the kit.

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
- **Filters and sort**: the search settings, opened from Search.

The app also covers the cases where there is nothing to show: a search with no results, an empty favorites list, and a network error with a way to try again.

## Designs

The app follows 13 mockups. They are on the [`assets/shelfmark-designs`](https://github.com/Online13/nitro-ui-kit/tree/assets/shelfmark-designs/shelfmark/designs) branch.

## Out of scope

Shelfmark does not sell books and does not open them for reading. It has no account, no reviews and no reading tracking.

## Run it

From the repository root:

```bash
bun install
bun run demo start
```

## Run it on iOS without a Mac

[Limrun](https://limrun.com) builds the app with a remote Xcode and runs it on a remote iOS simulator, shown in the browser. This is how the iOS side is tested from Linux or Windows. It needs a Limrun account and an API key.

Run every command from the repository root, not from `apps/demo`. The iOS project needs the `node_modules` of the workspace and the `.nitro/` folder that `nitro-ui prepare` generates, so the whole repository is sent to the build machine.

### First run

1. Save the API key. The CLI stores it in your home folder, outside the repository:

   ```bash
   npx -y lim set-api-key <your API key>
   ```

2. Create a simulator, then an Xcode sandbox attached to it. Both stop after one hour without activity:

   ```bash
   npx -y lim ios create --inactivity-timeout 1h
   npx -y lim xcode create --attach --simulator-id <simulator ID> --inactivity-timeout 1h
   ```

   The first command prints the simulator ID and the URL that shows it in the browser.

3. Send the repository to the sandbox and install the dependencies there. `bun install` also runs `nitro-ui prepare`:

   ```bash
   npx -y lim xcode run \
     --ignore '^apps/demo/android/' --ignore '^apps/docs/' --ignore '^docs/' \
     -- 'mise use -g bun@1 && bun install'
   ```

4. Build the app. A successful build installs the app on the simulator and starts it:

   ```bash
   npx -y lim xcode build . \
     --project apps/demo/ios/NitroUI.xcodeproj --scheme NitroUI --configuration Release \
     --ignore '^apps/demo/android/' --ignore '^apps/docs/' --ignore '^docs/'
   ```

   The first build takes about three minutes.

### After a change

Run the build command of step 4 again. It sends the changed files, builds and installs the app again. Run step 3 again only when the dependencies change.

### Good to know

- Build with `--configuration Release`. A Debug build starts on the "Dev Servers" screen, because the simulator cannot reach a dev server on your machine.
- To start with no saved data, for example to see the onboarding again, remove the app, then build again:

  ```bash
  npx -y lim ios terminate-app com.example.demo --id <simulator ID>
  npx -y lim ios simctl --id <simulator ID> -- uninstall booted com.example.demo
  ```

- When the simulator or the sandbox has stopped, create them again (step 2), then do steps 3 and 4. Limrun keeps a snapshot of the sandbox, so this build is faster than the first one.
- Do not use `lim run` for this app. It only sends the `ios/` folder, and the build fails because `.nitro/` is missing.
- Two file names that differ only by case, such as `routes.ts` and `Routes.tsx`, break the build: the file system of macOS does not tell them apart.
