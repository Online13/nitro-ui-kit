import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { ThemeSelect } from '@/components/theme-select';
import { appName, githubUrl } from './shared';

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: <span className="font-medium tracking-tight">{appName}</span>,
    },
    githubUrl,
    slots: { themeSwitch: ThemeSelect },
  };
}
