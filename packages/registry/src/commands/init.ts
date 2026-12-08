import { intro, outro } from '@clack/prompts';
import type { CommandContext } from '../cli.ts';

export async function init(_context: CommandContext): Promise<void> {
  intro('nui-kit init');
  outro('Not implemented yet.');
}
