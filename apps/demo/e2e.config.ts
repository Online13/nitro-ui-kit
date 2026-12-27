import type { E2EConfig } from 'e2e';
import { limrun } from '@e2e-dev/limrun';
import { mobile } from '@e2e-dev/mobile';

const bundleId = 'com.example.demo';

export default {
  targets: [
    {
      // A phone connected by USB, with the app installed on it.
      name: 'android',
      engine: mobile({ platform: 'android' }),
      app: { bundleId },
    },
    {
      // A simulator on Limrun: created for the run with the app, and deleted at its end.
      // It needs LIMRUN_API_KEY: the e2e:ios script reads it from the .env file of this folder.
      name: 'ios',
      engine: mobile({
        platform: 'ios',
        device: limrun({ hardTimeout: '30m', ios: { model: 'iphone' } }),
      }),
      app: { bundleId, appPath: './build/NitroUI.app' },
      // The tests of one file can run on several simulators, see `--workers` in e2e:ios.
      fullyParallel: true,
    },
  ],
  workers: 1,
} satisfies E2EConfig;
