import { mock } from 'bun:test';
import 'nitro-ui-testing-library/bun-setup';

mock.module('nitro-ui-pressable', () => require('./__mocks__/fake-pressable'));
mock.module('../../layer/src/specs/LayerHost.nitro', () =>
  require('./__mocks__/fake-layer-host'),
);
