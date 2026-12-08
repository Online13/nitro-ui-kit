import { intro, outro } from '@clack/prompts';
import type { CommandContext } from '../cli.ts';

export async function add(_context: CommandContext): Promise<void> {
  intro('nui-kit add');
  outro('Not implemented yet.');
}
