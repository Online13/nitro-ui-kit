import { BenchScreen } from './pressable-bench/BenchScreen';
// Bench: observes the native press detectors from the start (inert until the bench is open).
import './pressable-bench/instrument';
import { useBenchOpen } from './pressable-bench/useBenchEntry';
import { Routes } from './routes/Routes';

/** The app: its routes. The hidden Pressable bench replaces them when it is open. */
export function App() {
  return useBenchOpen() ? <BenchScreen /> : <Routes />;
}
