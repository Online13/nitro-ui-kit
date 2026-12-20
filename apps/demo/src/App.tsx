import { BenchScreen } from './pressable-bench/BenchScreen';
// Bench: observes the native press detectors from the start (inert until the bench is open).
import './pressable-bench/instrument';
import { useBenchOpen } from './pressable-bench/useBenchEntry';
import { Routes } from './routes/Routes';
import { appToast } from './features/toasts/app-toast';
import { toast } from './lib/ui/toast';

/**
 * The app: its routes, and the hosts of the toasts, above every screen. The hidden Pressable bench
 * replaces the routes when it is open.
 */
export function App() {
  return (
    <>
      {useBenchOpen() ? <BenchScreen /> : <Routes />}
      <toast.Host />
      <appToast.Host />
    </>
  );
}
