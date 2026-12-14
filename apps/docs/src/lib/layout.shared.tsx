import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { Logo } from '@/components/logo';
import { ThemeSelect } from '@/components/theme-select';
import { appName, githubUrl } from './shared';

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <>
          <Logo className="size-5" />
          <span className="font-medium tracking-tight">{appName}</span>
        </>
      ),
    },
    githubUrl,
    slots: { themeSwitch: ThemeSelect },
  };
}
