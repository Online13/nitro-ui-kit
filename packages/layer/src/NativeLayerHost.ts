import {
  registerView,
  viewPropsSetters,
  type SharedViewProps,
} from 'nitro-ui-renderer';
import type { LayerBackBehavior, LayerHost } from './specs/LayerHost.nitro';

interface NativeLayerHostProps extends SharedViewProps {
  host: LayerHost;
  backBehavior: LayerBackBehavior;
  passThrough: boolean;
}

declare module 'nitro-ui-renderer' {
  interface ViewDefinitionMap {
    LayerHost: { view: LayerHost; props: NativeLayerHostProps };
  }
}

/** The React side of a {@link LayerHost}: it mounts its children in the native layer. */
export const NativeLayerHost = registerView(
  'LayerHost',
  (props) => props.host,
  {
    ...viewPropsSetters,
    backBehavior: (host, backBehavior) => {
      host.backBehavior = backBehavior;
    },
    passThrough: (host, passThrough) => {
      host.passThrough = passThrough;
    },
  },
);
