import { Routes } from './routes/Routes';
import { toast } from './lib/ui/toast';

/** The app: its routes, and the host of the toasts, above every screen. */
export function App() {
  return (
    <>
      <Routes />
      <toast.Host />
    </>
  );
}
