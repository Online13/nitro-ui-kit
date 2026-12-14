import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { Logo } from '@/components/logo';
import { ThemeSelect } from '@/components/theme-select';
import { appName, appVersion, githubUrl } from './shared';

/**
 * @param showVersion - show the version of the kit beside the name, as the docs header does.
 */
export function baseOptions({
  showVersion = false,
}: { showVersion?: boolean } = {}): BaseLayoutProps {
  return {
    nav: {
      title: (
        <>
          <Logo className="size-5" />
          <span className="font-medium tracking-tight">{appName}</span>
          {showVersion && (
            <span className="rounded border border-fd-border px-1.5 font-mono text-[0.6875rem] leading-4 text-fd-muted-foreground">
              v{appVersion}
            </span>
          )}
        </>
      ),
    },
    githubUrl,
    slots: { themeSwitch: ThemeSelect },
  };
}
