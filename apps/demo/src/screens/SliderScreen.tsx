import { useState } from 'react';
import { View } from 'nitro-ui-renderer';
import { spacing } from '../lib/theme/theme';
import { Button, ButtonText } from '../lib/ui/button';
import { Field, FieldDescription, FieldLabel } from '../lib/ui/field';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { Slider } from '../lib/ui/slider';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Row } from '../components/atoms/Row';
import { toOptions } from '../utils/options';

const stepValues = ['none', '0.1', '0.25'] as const;
type StepValue = (typeof stepValues)[number];
const stepOptions = toOptions(stepValues);

/** Values the playground sets from outside, to show the slide. */
const presets = [0, 0.5, 1] as const;

/** Two decimals at most, without trailing zeros. */
const format = (value: number) => String(Math.round(value * 100) / 100);

/**
 * The Slider screen: drag, step, onChangeEnd, a value set from outside, disabled, without
 * onChange, min and max, in a form, and the layout prop.
 */
export function SliderScreen() {
  const [value, setValue] = useState(0.3);
  const [ended, setEnded] = useState<number | undefined>(undefined);
  const [step, setStep] = useState<StepValue>('none');
  const [flags, setFlags] = useState({ onChange: true, disabled: false });
  const [volume, setVolume] = useState(40);
  const [rating, setRating] = useState(3);
  const [textSize, setTextSize] = useState(17);
  const [savedTextSize, setSavedTextSize] = useState(17);
  const [brightness, setBrightness] = useState(0.6);

  return (
    <DemoScreen
      title="Slider"
      description="Picks a number in a range by dragging a thumb along a rail. A sideways drag moves the thumb, an up or down drag scrolls the screen."
    >
      <Playground
        align="stretch"
        result={`value: ${format(value)}. onChangeEnd: ${
          ended === undefined ? 'not called yet' : format(ended)
        }`}
        controls={
          <>
            <Control label="step">
              <SegmentedControl
                options={stepOptions}
                value={step}
                onChange={setStep}
              />
            </Control>
            <Control label="Props">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
            <Control label="Set value from outside: the thumb slides">
              <Row>
                {presets.map((preset) => (
                  <Button
                    key={preset}
                    variant="contained"
                    size="small"
                    onPress={() => setValue(preset)}
                  >
                    <ButtonText>{String(preset)}</ButtonText>
                  </Button>
                ))}
              </Row>
            </Control>
          </>
        }
      >
        <Slider
          value={value}
          onChange={flags.onChange ? setValue : undefined}
          onChangeEnd={setEnded}
          step={step === 'none' ? undefined : Number(step)}
          disabled={flags.disabled}
        />
      </Playground>

      <Section title="States">
        <Preview>
          <Control label="value at min">
            <Slider value={0} onChange={() => {}} />
          </Control>
          <Control label="value at max">
            <Slider value={1} onChange={() => {}} />
          </Control>
          <Control label="without onChange: shows the value, takes no drag">
            <Slider value={0.5} />
          </Control>
          <Control label="disabled">
            <Slider value={0.5} onChange={() => {}} disabled />
          </Control>
        </Preview>
      </Section>

      <Section
        title="Range and step"
        description="min, max and step set the values the drag gives."
      >
        <Control label="min={0} max={100} step={5}">
          <Preview result={`Volume: ${volume}`}>
            <Slider
              value={volume}
              onChange={setVolume}
              min={0}
              max={100}
              step={5}
            />
          </Preview>
        </Control>
        <Control label="min={1} max={5} step={1}">
          <Preview result={`Rating: ${rating} of 5`}>
            <Slider
              value={rating}
              onChange={setRating}
              min={1}
              max={5}
              step={1}
            />
          </Preview>
        </Control>
      </Section>

      <Section
        title="In a form"
        description="onChange shows the value during the drag, onChangeEnd saves it once."
      >
        <Preview result={`Saved: ${savedTextSize} pt`}>
          <Field>
            <FieldLabel>Text size</FieldLabel>
            <Slider
              value={textSize}
              onChange={setTextSize}
              onChangeEnd={setSavedTextSize}
              min={13}
              max={28}
              step={1}
            />
            <FieldDescription>{`${textSize} pt`}</FieldDescription>
          </Field>
        </Preview>
      </Section>

      <Section
        title="Layout"
        description="layout is merged into the control layout, here flex: 1 in a row."
      >
        <Preview result={`Brightness: ${format(brightness)}`}>
          <View
            layout={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
            }}
          >
            <Text variant="caption">Dim</Text>
            <Slider
              value={brightness}
              onChange={setBrightness}
              layout={{ flex: 1 }}
            />
            <Text variant="caption">Bright</Text>
          </View>
        </Preview>
      </Section>
    </DemoScreen>
  );
}
