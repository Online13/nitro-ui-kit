import { BenchScreen } from './pressable-bench/BenchScreen';
// Bench: observes the native press detectors from the start (inert until the bench is open).
import './pressable-bench/instrument';
import { useBenchOpen } from './pressable-bench/useBenchEntry';
import { Routes } from './routes/Routes';
import { appSnackbar } from './features/snackbars/app-snackbar';
import { appToast } from './features/toasts/app-toast';
import { snackbar } from './lib/ui/snackbar';
import { toast } from './lib/ui/toast';

/**
 * The app: its routes, and the hosts of the toasts and the snackbars, above every screen. The hidden
 * Pressable bench replaces the routes when it is open.
 */
export function App() {
  return (
    <>
      {useBenchOpen() ? <BenchScreen /> : <Routes />}
      <toast.Host />
      <appToast.Host />
      <snackbar.Host />
      <appSnackbar.Host />
    </>
  );
}
