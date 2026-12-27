# Demo

The demo app of nitro-ui-kit shows each component of the kit on iOS and Android, one screen per component. It is where every component is checked on a device.

It has no data, no network and no feature of its own: only the components. For the kit used in a real app, see [Shelfmark](../example/README.md), in `apps/example`.

## What it shows

- **Home** lists the components of [`packages/kit/registry.json`](../../packages/kit/registry.json), in the sections of the docs sidebar: Core, Typography, Actions, Forms, Display, Layout, Feedback and Overlays. Core also has `nitro-ui-layer`, the native package the kit `Menu`, `ContextMenu`, `Dialog`, `BottomSheet`, `Toast` and `Snackbar` are built on.
- **One screen per component** starts with a playground: the component in a frame, and under it the controls that set its props. Then titled sections show its states side by side, the component in context (a form, a list) and its edge cases. When a component reacts to a press, a line says what the press did.

The app follows the color scheme of the system. To see the screens in dark, switch the device to dark mode.

## How the kit got here

The kit is installed the way an app installs it, with the CLI from source and the registry built from this repository:

```bash
bun run registry:build
# serve apps/docs/public on http://127.0.0.1:4877, then, in apps/demo:
node ../../packages/registry/src/index.ts init --yes
node ../../packages/registry/src/index.ts add --yes <every item>
```

`nitro-ui-kit.config.json` sets the folders of `apps/example`: the components in `src/lib/ui`, the theme in `src/lib/theme`. The copies are not linked to `packages/kit`: when a component changes, copy it again with `add --yes <item>`, from the built registry.

## Run it

From the repository root:

```bash
bun install
bun run demo start
```

Press `i` or `a` in the dev server to build and open the app on iOS or Android.

Native builds need the NitroUI build tools: Xcode 27 on an Apple Silicon Mac for iOS, and JDK 17, Android SDK 36, NDK 29.0.14206865, CMake 3.22.1 and Python 3 for Android (see the README of `nitro-ui-cli`). Without them, build on Limrun, as below.

### On iOS without a Mac

[Run Shelfmark on iOS without a Mac](../example/NO-MAC.md) explains the Limrun setup: the API key, the simulator and the Xcode sandbox. For this app, steps 3 and 4 are, from the repository root:

```bash
npx -y lim xcode run \
  --ignore '^apps/demo/android/' --ignore '^apps/example/android/' --ignore '^apps/docs/' --ignore '^docs/' \
  -- 'mise use -g bun@1 && bun install'
```

```bash
npx -y lim xcode build . \
  --project apps/demo/ios/NitroUI.xcodeproj --scheme NitroUI --configuration Release \
  --ignore '^apps/demo/android/' --ignore '^apps/example/android/' --ignore '^apps/docs/' --ignore '^docs/'
```

### The iOS app for the end-to-end tests

The [end-to-end tests](../../CONTRIBUTING.md#end-to-end-tests) install the app from `apps/demo/build/NitroUI.app`. No simulator is needed for the build. Create an Xcode sandbox, run the two commands above with `--id <xcode ID>`, then pack the app, download it and delete the sandbox:

```bash
npx -y lim xcode create --inactivity-timeout 20m
```

```bash
npx -y lim xcode run --id <xcode ID> \
  --ignore '^apps/demo/android/' --ignore '^apps/example/android/' --ignore '^apps/docs/' --ignore '^docs/' \
  -- 'tar -czf NitroUI.app.tgz -C .limbuild-sandbox/derived-data/Build/Products/Release-iphonesimulator NitroUI.app'
npx -y lim xcode pull-file NitroUI.app.tgz /tmp/NitroUI.app.tgz --id <xcode ID>
mkdir -p apps/demo/build && tar -xzf /tmp/NitroUI.app.tgz -C apps/demo/build
npx -y lim xcode delete <xcode ID>
```

### On Android without the Android SDK

Limrun also has Android emulators and Gradle sandboxes. From the repository root, create both, install the dependencies and build a Release APK in the sandbox with the NitroUI CLI, then install it on the emulator:

```bash
npx -y lim android create --inactivity-timeout 1h
npx -y lim gradle create --inactivity-timeout 1h
```

```bash
npx -y lim gradle run --id <gradle ID> \
  --ignore '^apps/demo/ios/' --ignore '^apps/example/ios/' --ignore '^apps/docs/' --ignore '^docs/' \
  -- 'mise use -g bun@1 && bun install && cd apps/demo && bun run android --build-only --release --abi x86_64'
```

```bash
npx -y lim gradle pull-file <APK path printed by the build> demo-release.apk --id <gradle ID>
npx -y lim android install demo-release.apk --no-daemon --id <android ID>
```

`lim android create` also starts an ADB tunnel to the emulator on your machine: it is not needed for these steps.

### Identifiers

The demo app is `com.example.demo` on iOS (bundle identifier) and Android (application ID), and Shelfmark is `com.example.shelfmark`: the two apps can be installed side by side.

## Add the screen of a new component

See [AGENTS.md](AGENTS.md#add-the-screen-of-a-new-component).
