import { useEffect, useState } from 'react';
import {
  Button,
  ButtonIcon,
  ButtonSpinner,
  ButtonText,
  type ButtonColor,
  type ButtonSize,
  type ButtonVariant,
} from '../lib/ui/button';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import { Row } from '../components/atoms/Row';
import { usePressLog } from '../hooks/usePressLog';
import { icons } from '../assets/icons';

const variants: readonly ButtonVariant[] = [
  'fill',
  'contained',
  'ghost',
  'link',
];
const colors: readonly ButtonColor[] = [
  'primary',
  'secondary',
  'destructive',
  'accent',
];
const sizes: readonly ButtonSize[] = ['small', 'normal', 'big'];

/** Seconds the loading example stays loading after a press. */
const LOADING_SECONDS = 2;

/** The Button screen: each variant, color and size, ButtonIcon, ButtonSpinner and disabled. */
export function ButtonScreen() {
  const variant = usePressLog();
  const color = usePressLog();
  const contained = usePressLog();
  const size = usePressLog();
  const icon = usePressLog();
  const disabled = usePressLog();
  const spinner = usePressLog();
  const stretch = usePressLog();
  const [loading, setLoading] = useState(false);
  const [saves, setSaves] = useState(0);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setLoading(false);
      setSaves((count) => count + 1);
    }, LOADING_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <DemoScreen
      title="Button"
      description="Action button with variants, colors and sizes. Its parts, ButtonText, ButtonIcon and ButtonSpinner, take their color and size from it."
    >
      <Example
        caption="variant: fill (the default), contained, ghost, link"
        result={variant.result}
      >
        <Row>
          {variants.map((name) => (
            <Button key={name} variant={name} onPress={variant.press(name)}>
              <ButtonText>{name}</ButtonText>
            </Button>
          ))}
        </Row>
      </Example>

      <Example
        caption="color, on fill: primary (the default), secondary, destructive, accent"
        result={color.result}
      >
        <Row>
          {colors.map((name) => (
            <Button key={name} color={name} onPress={color.press(name)}>
              <ButtonText>{name}</ButtonText>
            </Button>
          ))}
        </Row>
      </Example>

      <Example
        caption={'color, on variant="contained"'}
        result={contained.result}
      >
        <Row>
          {colors.map((name) => (
            <Button
              key={name}
              variant="contained"
              color={name}
              onPress={contained.press(name)}
            >
              <ButtonText>{name}</ButtonText>
            </Button>
          ))}
        </Row>
      </Example>

      <Example
        caption="size: small, normal (the default), big"
        result={size.result}
      >
        <Row>
          {sizes.map((name) => (
            <Button key={name} size={name} onPress={size.press(name)}>
              <ButtonIcon source={icons.star} />
              <ButtonText>{name}</ButtonText>
            </Button>
          ))}
        </Row>
      </Example>

      <Example
        caption="ButtonIcon: before or after the text, or alone"
        result={icon.result}
      >
        <Row>
          <Button onPress={icon.press('Icon first')}>
            <ButtonIcon source={icons.heart} />
            <ButtonText>Save</ButtonText>
          </Button>
          <Button variant="contained" onPress={icon.press('Icon last')}>
            <ButtonText>Next</ButtonText>
            <ButtonIcon source={icons.chevronForward} />
          </Button>
          <Button variant="ghost" onPress={icon.press('Icon only')}>
            <ButtonIcon source={icons.search} />
          </Button>
        </Row>
      </Example>

      <Example
        caption={`ButtonSpinner with disabled: press, it loads for ${LOADING_SECONDS} s`}
        result={
          loading
            ? 'Loading…'
            : `Saved ${saves} ${saves === 1 ? 'time' : 'times'}. ${spinner.result}`
        }
      >
        <Row>
          <Button disabled={loading} onPress={() => setLoading(true)}>
            {loading ? <ButtonSpinner /> : <ButtonIcon source={icons.heart} />}
            <ButtonText>{loading ? 'Saving' : 'Save'}</ButtonText>
          </Button>
          {sizes.map((name) => (
            <Button
              key={name}
              size={name}
              variant="contained"
              onPress={spinner.press(`Spinner ${name}`)}
            >
              <ButtonSpinner />
              <ButtonText>{name}</ButtonText>
            </Button>
          ))}
        </Row>
      </Example>

      <Example
        caption="disabled: dimmed, onPress never runs"
        result={disabled.result}
      >
        <Row>
          {variants.map((name) => (
            <Button
              key={name}
              variant={name}
              disabled
              onPress={disabled.press(name)}
            >
              <ButtonText>{name}</ButtonText>
            </Button>
          ))}
        </Row>
      </Example>

      <Example
        caption="layout: merged into the button layout, here alignSelf: 'stretch'"
        result={stretch.result}
      >
        <Button
          layout={{ alignSelf: 'stretch' }}
          onPress={stretch.press('Full width')}
        >
          <ButtonText>Full width</ButtonText>
        </Button>
      </Example>
    </DemoScreen>
  );
}
