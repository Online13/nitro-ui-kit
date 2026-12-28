import { useState } from 'react';
import { View } from 'nitro-ui-renderer';
import { opacity, radius, sizes, spacing, useTheme } from '../lib/theme/theme';
import { Button, ButtonText } from '../lib/ui/button';
import { Field, FieldDescription, FieldLabel } from '../lib/ui/field';
import {
  RangeSlider,
  RangeSliderRange,
  RangeSliderSteps,
  RangeSliderThumb,
  RangeSliderTrack,
} from '../lib/ui/range-slider';
import { SegmentedControl } from '../lib/ui/segmented-control';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { Row } from '../components/atoms/Row';
import { toOptions } from '../utils/options';

type Range = [number, number];

const stepValues = ['none', '0.1', '0.25'] as const;
type StepValue = (typeof stepValues)[number];
const stepOptions = toOptions(stepValues);

const distanceValues = ['0', '0.1', '0.3'] as const;
type DistanceValue = (typeof distanceValues)[number];
const distanceOptions = toOptions(distanceValues);

/** Values the playground sets from outside, to show the slide. */
const presets: Range[] = [
  [0, 1],
  [0.25, 0.75],
  [0.5, 0.5],
];

const clothes = [
  { value: 'xs', label: 'XS' },
  { value: 's', label: 'S' },
  { value: 'm', label: 'M' },
  { value: 'l', label: 'L' },
  { value: 'xl', label: 'XL' },
];

const decades = [1980, 1990, 2000, 2010, 2020].map((value) => ({
  value,
  label: `${value}s`,
}));

/** Two decimals at most, without trailing zeros. */
const format = (range: readonly number[]) =>
  range.map((value) => String(Math.round(value * 100) / 100)).join(' to ');

/**
 * The RangeSlider screen: drag, step, minDistance, onChangeEnd, values set from outside, disabled,
 * without onChange, thumbs at the same place, min and max, a list of choices, the steps, custom
 * parts, in a form, and the layout prop.
 */
export function RangeSliderScreen() {
  const theme = useTheme();
  const [value, setValue] = useState<Range>([0.2, 0.8]);
  const [ended, setEnded] = useState<Range | undefined>(undefined);
  const [step, setStep] = useState<StepValue>('none');
  const [distance, setDistance] = useState<DistanceValue>('0');
  const [flags, setFlags] = useState({ onChange: true, disabled: false });
  const [same, setSame] = useState<Range>([50, 50]);
  const [atMax, setAtMax] = useState<Range>([100, 100]);
  const [price, setPrice] = useState<Range>([100, 300]);
  const [nights, setNights] = useState<Range>([2, 7]);
  const [size, setSize] = useState<[string, string]>(['s', 'l']);
  const [years, setYears] = useState<Range>([1990, 2010]);
  const [level, setLevel] = useState<Range>([25, 75]);
  const [custom, setCustom] = useState<Range>([1990, 2010]);
  const [pages, setPages] = useState<Range>([200, 600]);
  const [searched, setSearched] = useState<Range>([200, 600]);
  const [hours, setHours] = useState<Range>([9, 17]);

  return (
    <DemoScreen
      title="RangeSlider"
      description="Picks a low and a high value by dragging two thumbs along a rail. A sideways drag moves the nearest thumb, a press on the rail or on a step moves it there, an up or down drag scrolls the screen."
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
            <Control label="minDistance">
              <SegmentedControl
                options={distanceOptions}
                value={distance}
                onChange={setDistance}
              />
            </Control>
            <Control label="Props">
              <FlagChips flags={flags} onChange={setFlags} />
            </Control>
            <Control label="Set value from outside: the thumbs slide">
              <Row>
                {presets.map((preset) => (
                  <Button
                    key={preset.join()}
                    variant="outline"
                    size="small"
                    onPress={() => setValue(preset)}
                  >
                    <ButtonText>{format(preset)}</ButtonText>
                  </Button>
                ))}
              </Row>
            </Control>
          </>
        }
      >
        <RangeSlider
          value={value}
          onChange={flags.onChange ? setValue : undefined}
          onChangeEnd={setEnded}
          step={step === 'none' ? undefined : Number(step)}
          minDistance={Number(distance)}
          disabled={flags.disabled}
        />
      </Playground>

      <Section title="States">
        <Preview>
          <Control label="value at min and max">
            <RangeSlider value={[0, 1]} onChange={() => {}} />
          </Control>
          <Control label="without onChange: shows the values, takes no drag">
            <RangeSlider value={[0.25, 0.75]} />
          </Control>
          <Control label="disabled">
            <RangeSlider value={[0.25, 0.75]} onChange={() => {}} disabled />
          </Control>
        </Preview>
      </Section>

      <Section
        title="Same place"
        description="The direction of the drag, or the side of the press, chooses the thumb: to the left the low one, to the right the high one."
      >
        <Control label="both at 50">
          <Preview result={`Same: ${format(same)}`}>
            <RangeSlider
              value={same}
              onChange={setSame}
              min={0}
              max={100}
              step={1}
            />
          </Preview>
        </Control>
        <Control label="both at max">
          <Preview result={`At max: ${format(atMax)}`}>
            <RangeSlider
              value={atMax}
              onChange={setAtMax}
              min={0}
              max={100}
              step={1}
            />
          </Preview>
        </Control>
      </Section>

      <Section
        title="Range and step"
        description="min, max and step set the values the drag gives, minDistance keeps the two apart."
      >
        <Control label="min={0} max={500} step={10} minDistance={50}">
          <Preview result={`Price: ${format(price)}`}>
            <RangeSlider
              value={price}
              onChange={setPrice}
              min={0}
              max={500}
              step={10}
              minDistance={50}
            />
          </Preview>
        </Control>
        <Control label="min={1} max={10} step={1}">
          <Preview result={`Nights: ${format(nights)}`}>
            <RangeSlider
              value={nights}
              onChange={setNights}
              min={1}
              max={10}
              step={1}
            />
          </Preview>
        </Control>
      </Section>

      <Section
        title="A list of choices"
        description="options gives the choices, at equal distances. onChange gives the value of the two choices."
      >
        <Control label="options">
          <Preview result={`Sizes: ${size.join(' to ')}`}>
            <RangeSlider options={clothes} value={size} onChange={setSize} />
          </Preview>
        </Control>
        <Control label="minDistance={1}: never the same choice">
          <Preview result={`Years: ${format(years)}`}>
            <RangeSlider
              options={decades}
              value={years}
              onChange={setYears}
              minDistance={1}
            />
          </Preview>
        </Control>
      </Section>

      <Section
        title="Parts"
        description="Children replace the default parts: each one can be restyled, moved or left out."
      >
        <Control label="RangeSliderSteps on a range, count={5} step={25}">
          <Preview result={`Level: ${format(level)}`}>
            <RangeSlider
              value={level}
              onChange={setLevel}
              min={0}
              max={100}
              step={25}
            >
              <RangeSliderTrack>
                <RangeSliderRange />
              </RangeSliderTrack>
              <RangeSliderSteps count={5} />
              <RangeSliderThumb bound="low" />
              <RangeSliderThumb bound="high" />
            </RangeSlider>
          </Preview>
        </Control>
        <Control label="renderItem, above a thick rail, thumbSize={32}">
          <Preview result={`Custom: ${format(custom)}`}>
            <RangeSlider
              options={decades}
              value={custom}
              onChange={setCustom}
              thumbSize={sizes.icon + spacing.sm}
            >
              <RangeSliderSteps
                renderItem={({ value: decade, inRange }) => (
                  <Text
                    variant="caption"
                    color={inRange ? 'accent' : 'secondary'}
                  >
                    {String(decade)}
                  </Text>
                )}
              />
              <RangeSliderTrack layout={{ height: spacing.sm }}>
                <RangeSliderRange style={{ background: theme.accent }} />
              </RangeSliderTrack>
              <RangeSliderThumb
                bound="low"
                style={{
                  background: theme.accent,
                  borderColor: theme.accent,
                  cornerRadius: radius.md,
                }}
              />
              <RangeSliderThumb
                bound="high"
                style={{ borderColor: theme.accent }}
              />
            </RangeSlider>
          </Preview>
        </Control>
        <Control label="without RangeSliderThumb">
          <Preview>
            <RangeSlider options={clothes} value={size} onChange={setSize}>
              <RangeSliderTrack>
                <RangeSliderRange />
              </RangeSliderTrack>
              <RangeSliderSteps
                renderItem={({ label, inRange }) => (
                  <View style={{ opacity: inRange ? 1 : opacity.disabled }}>
                    {label}
                  </View>
                )}
              />
            </RangeSlider>
          </Preview>
        </Control>
      </Section>

      <Section
        title="In a form"
        description="onChange shows the values during the drag, onChangeEnd searches once."
      >
        <Preview result={`Searched: ${format(searched)} pages`}>
          <Field>
            <FieldLabel>Length</FieldLabel>
            <RangeSlider
              value={pages}
              onChange={setPages}
              onChangeEnd={setSearched}
              min={0}
              max={1000}
              step={50}
            />
            <FieldDescription>{`${format(pages)} pages`}</FieldDescription>
          </Field>
        </Preview>
      </Section>

      <Section
        title="Layout"
        description="layout is merged into the control layout, here flex: 1 in a row."
      >
        <Preview result={`Hours: ${format(hours)}`}>
          <View
            layout={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.md,
            }}
          >
            <Text variant="caption">0h</Text>
            <RangeSlider
              value={hours}
              onChange={setHours}
              min={0}
              max={24}
              step={1}
              layout={{ flex: 1 }}
            />
            <Text variant="caption">24h</Text>
          </View>
        </Preview>
      </Section>
    </DemoScreen>
  );
}
