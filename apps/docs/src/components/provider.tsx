import { navigate } from 'astro:transitions/client';
import type { ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider/astro';
import SearchDialog from '@/components/search';
import { ThemeKey } from '@/components/theme-key';

export interface ProviderProps {
  /** `Astro.url.pathname` */
  pathname: string;
  /** `Astro.params` */
  params: Record<string, string | undefined>;
  children?: ReactNode;
}

export function Provider({ pathname, params, children }: ProviderProps) {
  return (
    <RootProvider
      pathname={pathname}
      params={params}
      navigate={navigate}
      search={{ SearchDialog }}
      // The theme follows the system until the reader picks one. ThemeKey has the `D` shortcut.
      theme={{ defaultTheme: 'system', hotKey: false }}
    >
      <ThemeKey />
      {children}
    </RootProvider>
  );
}
