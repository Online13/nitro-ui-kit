import { Chip } from '../../lib/ui/chip';
import { Row } from '../atoms/Row';

export interface FlagChipsProps<F extends Record<string, boolean>> {
  /** One chip per key, in the order of the keys. The key is the label of the chip. */
  flags: F;
  /** Called with the flags after a press: the pressed one has the other value. */
  onChange: (flags: F) => void;
}

/** Chips that turn props and parts on and off in a `Playground`. A selected chip is on. */
export function FlagChips<F extends Record<string, boolean>>({
  flags,
  onChange,
}: FlagChipsProps<F>) {
  const names = Object.keys(flags);
  return (
    <Row>
      {names.map((name) => (
        <Chip
          key={name}
          label={name}
          selected={flags[name] === true}
          onPress={() => onChange({ ...flags, [name]: !flags[name] })}
        />
      ))}
    </Row>
  );
}
