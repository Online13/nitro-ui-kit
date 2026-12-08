import { intro, log, outro, spinner } from '@clack/prompts';
import type { CommandContext } from '../cli.ts';
import { readConfig } from '../config.ts';
import { CliError } from '../errors.ts';
import { resolveItems } from '../resolve.ts';

export async function add({ cwd, args }: CommandContext): Promise<void> {
  intro('nui-kit add');
  if (args.length === 0) {
    throw new CliError('Name at least one item: nui-kit add <item...>');
  }
  const config = readConfig(cwd);

  const progress = spinner();
  progress.start('Resolving items');
  let resolved;
  try {
    resolved = await resolveItems(args, config.registry);
  } catch (error) {
    progress.error('Could not resolve the items');
    throw error;
  }
  progress.stop(
    `Resolved ${resolved.length} ${resolved.length === 1 ? 'item' : 'items'}: ${resolved
      .map(({ item }) => item.name)
      .join(', ')}`,
  );

  log.info('Writing files is not implemented yet.');
  outro('Done.');
}
