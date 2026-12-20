import { createContext, use, type ReactNode } from 'react';
import { useRootContext, type ViewController } from 'nitro-ui-renderer';
import { snackbar } from '../../lib/ui/snackbar';

/** The controller of the screen that holds the tabs. Its view goes down to the edge of the window. */
const TabsControllerContext = createContext<ViewController | undefined>(
  undefined,
);

/** Around a tab navigator, for the `useTabSnackbar()` of its screens. */
export function TabSnackbarProvider({ children }: { children: ReactNode }) {
  return (
    <TabsControllerContext value={useRootContext()}>
      {children}
    </TabsControllerContext>
  );
}

/** Where the safe area of a controller ends, in points from the top of the window. */
function safeBottom({ view }: ViewController) {
  const { y, height } = view.getFrameInWindow();
  return y + height - view.safeAreaInsets.bottom;
}

/**
 * `snackbar`, for the screens inside the tabs: `show()` puts it above the tab bar.
 *
 * The height of the bar is measured when the snackbar is shown: it is how much higher the safe area
 * ends in the screen of a tab than in the screen that holds the tabs. On iOS the bar is in the
 * bottom safe area of the tab, and on Android the tab ends above the bar.
 */
export function useTabSnackbar(): typeof snackbar {
  const tabs = use(TabsControllerContext);
  const tab = useRootContext();
  if (tabs === undefined) {
    throw new Error('useTabSnackbar must be inside a TabSnackbarProvider.');
  }
  return {
    ...snackbar,
    show: (data, options) => {
      const offset = Math.max(0, safeBottom(tabs) - safeBottom(tab));
      return snackbar.show(data, { offset, ...options });
    },
  };
}
