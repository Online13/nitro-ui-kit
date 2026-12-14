# Run Shelfmark on iOS without a Mac

[Limrun](https://limrun.com) builds the app with a remote Xcode and runs it on a remote iOS simulator, shown in the browser. This is how the iOS side is tested from Linux or Windows. It needs a Limrun account and an API key.

Run every command from the repository root, not from `apps/example`. The iOS project needs the `node_modules` of the workspace and the `.nitro/` folder that `nitro-ui prepare` generates, so the whole repository is sent to the build machine.

## First run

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
     --ignore '^apps/example/android/' --ignore '^apps/docs/' --ignore '^docs/' \
     -- 'mise use -g bun@1 && bun install'
   ```

4. Build the app. A successful build installs the app on the simulator and starts it:

   ```bash
   npx -y lim xcode build . \
     --project apps/example/ios/NitroUI.xcodeproj --scheme NitroUI --configuration Release \
     --ignore '^apps/example/android/' --ignore '^apps/docs/' --ignore '^docs/'
   ```

   The first build takes about three minutes.

## After a change

Run the build command of step 4 again. It sends the changed files, builds and installs the app again. Run step 3 again only when the dependencies change.

## Good to know

- Build with `--configuration Release`. A Debug build starts on the "Dev Servers" screen, because the simulator cannot reach a dev server on your machine.
- To start with no saved data, for example to see the onboarding again, remove the app, then build again:

  ```bash
  npx -y lim ios terminate-app com.example.shelfmark --id <simulator ID>
  npx -y lim ios simctl --id <simulator ID> -- uninstall booted com.example.shelfmark
  ```

- When the simulator or the sandbox has stopped, create them again (step 2), then do steps 3 and 4. Limrun keeps a snapshot of the sandbox, so this build is faster than the first one.
- Do not use `lim run` for this app. It only sends the `ios/` folder, and the build fails because `.nitro/` is missing.
- Two file names that differ only by case, such as `routes.ts` and `Routes.tsx`, break the build: the file system of macOS does not tell them apart.
