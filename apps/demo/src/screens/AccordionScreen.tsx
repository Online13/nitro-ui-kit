import { useState } from 'react';
import { View } from 'nitro-ui-renderer';
import { spacing } from '../lib/theme/theme';
import {
  Accordion,
  AccordionChevron,
  AccordionContent,
  AccordionItem,
  AccordionTitle,
  AccordionTrigger,
  useAccordionItem,
} from '../lib/ui/accordion';
import { Button, ButtonText } from '../lib/ui/button';
import { Icon } from '../lib/ui/icon';
import { Text } from '../lib/ui/text';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Playground } from '../components/organisms/Playground';
import { Control } from '../components/molecules/Control';
import { FlagChips } from '../components/molecules/FlagChips';
import { Preview } from '../components/molecules/Preview';
import { Section } from '../components/molecules/Section';
import { icons } from '../assets/icons';

type Topic = 'shipping' | 'returns' | 'payment';
const topics: readonly { value: Topic; title: string; text: string }[] = [
  {
    value: 'shipping',
    title: 'Shipping',
    text: 'Delivered in 3 to 5 days, with a link to follow the parcel.',
  },
  { value: 'returns', title: 'Returns', text: 'Free for 30 days.' },
  {
    value: 'payment',
    title: 'Payment',
    text: 'By card, or on the invoice. The card is charged when the order leaves.',
  },
];

/** What the result line says about the value of an accordion. */
const describe = (value: string | null | readonly string[]) =>
  value === null || typeof value === 'string'
    ? `value: ${value}`
    : `value: [${value.join(', ')}]`;

/** An icon of the app in place of AccordionChevron: it reads the state of its section. */
function PlusMinus() {
  const { expanded } = useAccordionItem();
  return <Icon source={expanded ? icons.minus : icons.plus} />;
}

/** A line of the app in a header, which reads both values of `useAccordionItem`. */
function StateLabel() {
  const { expanded, disabled } = useAccordionItem();
  return (
    <Text variant="secondary">
      {disabled ? 'Not available' : expanded ? 'Hide' : 'Show'}
    </Text>
  );
}

/** A content with a state of its own: it starts again at 0 each time its section opens. */
function Counter() {
  const [count, setCount] = useState(0);
  return (
    <View layout={{ gap: spacing.sm, alignItems: 'flex-start' }}>
      <Text variant="secondary">{`Pressed ${count} times since this section was opened.`}</Text>
      <Button
        variant="contained"
        size="small"
        onPress={() => setCount((current) => current + 1)}
      >
        <ButtonText>Press</ButtonText>
      </Button>
    </View>
  );
}

/**
 * The Accordion screen: one section open or several, a disabled section, a header of its own with
 * `useAccordionItem`, the content that is mounted only when its section is open, other orders of
 * the parts, a long title, and sections that come and go. A line under each accordion shows that
 * what is below moves.
 */
export function AccordionScreen() {
  const [single, setSingle] = useState<Topic | null>('shipping');
  const [several, setSeveral] = useState<Topic[]>(['shipping']);
  const [flags, setFlags] = useState({
    multiple: false,
    'disabled (last section)': false,
    AccordionChevron: true,
  });
  const [own, setOwn] = useState<string | null>('plus');
  const [mounted, setMounted] = useState<string[]>(['first']);
  const [order, setOrder] = useState<string[]>([]);
  const [long, setLong] = useState<string | null>(null);
  const [shown, setShown] = useState({
    first: true,
    second: true,
    third: true,
  });
  const [comeAndGo, setComeAndGo] = useState<string | null>(null);

  const disableLast = flags['disabled (last section)'];
  const sections = topics.map((topic, index) => (
    <AccordionItem
      key={topic.value}
      value={topic.value}
      disabled={disableLast && index === topics.length - 1}
    >
      <AccordionTrigger>
        <AccordionTitle>{topic.title}</AccordionTitle>
        {flags.AccordionChevron && <AccordionChevron />}
      </AccordionTrigger>
      <AccordionContent>
        <Text variant="secondary">{topic.text}</Text>
      </AccordionContent>
    </AccordionItem>
  ));

  return (
    <DemoScreen
      title="Accordion"
      description="A list of sections, each with a header that opens and closes its content. A section opens at once, and what is below moves with it."
    >
      <Playground
        align="stretch"
        result={describe(flags.multiple ? several : single)}
        controls={
          <Control label="Accordion, AccordionItem and parts">
            <FlagChips flags={flags} onChange={setFlags} />
          </Control>
        }
      >
        {flags.multiple ? (
          <Accordion multiple value={several} onChange={setSeveral}>
            {sections}
          </Accordion>
        ) : (
          <Accordion value={single} onChange={setSingle}>
            {sections}
          </Accordion>
        )}
      </Playground>

      <Section
        title="States"
        description="A disabled header is dimmed and takes no press. Its content is not dimmed."
      >
        <Control label="Closed, open, disabled, and disabled while open">
          <Preview>
            <Accordion multiple value={['open', 'both']} onChange={() => {}}>
              <AccordionItem value="closed">
                <AccordionTrigger>
                  <AccordionTitle>Closed</AccordionTitle>
                  <AccordionChevron />
                </AccordionTrigger>
                <AccordionContent>
                  <Text variant="secondary">Not mounted.</Text>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="open">
                <AccordionTrigger>
                  <AccordionTitle>Open</AccordionTitle>
                  <AccordionChevron />
                </AccordionTrigger>
                <AccordionContent>
                  <Text variant="secondary">The content of the section.</Text>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="disabled" disabled>
                <AccordionTrigger>
                  <AccordionTitle>disabled</AccordionTitle>
                  <AccordionChevron />
                </AccordionTrigger>
                <AccordionContent>
                  <Text variant="secondary">Not mounted.</Text>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="both" disabled>
                <AccordionTrigger>
                  <AccordionTitle>disabled, open</AccordionTitle>
                  <AccordionChevron />
                </AccordionTrigger>
                <AccordionContent>
                  <Text variant="secondary">It cannot be closed.</Text>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </Preview>
        </Control>
      </Section>

      <Section
        title="Own header"
        description="A component inside an AccordionItem reads expanded and disabled with useAccordionItem."
      >
        <Preview result={describe(own)}>
          <Accordion value={own} onChange={setOwn}>
            <AccordionItem value="plus">
              <AccordionTrigger>
                <AccordionTitle>A plus and a minus</AccordionTitle>
                <PlusMinus />
              </AccordionTrigger>
              <AccordionContent>
                <Text variant="secondary">
                  Two icons of the app, in place of AccordionChevron.
                </Text>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="label">
              <AccordionTrigger>
                <AccordionTitle>A label</AccordionTitle>
                <StateLabel />
              </AccordionTrigger>
              <AccordionContent>
                <Text variant="secondary">
                  The label changes with expanded.
                </Text>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="disabled" disabled>
              <AccordionTrigger>
                <AccordionTitle>A disabled section</AccordionTitle>
                <StateLabel />
              </AccordionTrigger>
              <AccordionContent>
                <Text variant="secondary">Not mounted.</Text>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          <Text>This line is below the accordion.</Text>
        </Preview>
      </Section>

      <Section
        title="Content"
        description="Only the content of the open sections is mounted. Press a button, close the section and open it: the count starts again."
      >
        <Preview result={describe(mounted)}>
          <Accordion multiple value={mounted} onChange={setMounted}>
            <AccordionItem value="first">
              <AccordionTrigger>
                <AccordionTitle>First counter</AccordionTitle>
                <AccordionChevron />
              </AccordionTrigger>
              <AccordionContent>
                <Counter />
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="second">
              <AccordionTrigger>
                <AccordionTitle>Second counter</AccordionTitle>
                <AccordionChevron />
              </AccordionTrigger>
              <AccordionContent>
                <Counter />
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          <Text>This line is below the accordion.</Text>
        </Preview>
      </Section>

      <Section
        title="Layout"
        description="The parts go in any order, with other content between them."
      >
        <Preview result={describe(order)}>
          <Accordion multiple value={order} onChange={setOrder}>
            <AccordionItem value="between">
              <AccordionTrigger>
                <AccordionTitle>A line always visible</AccordionTitle>
                <AccordionChevron />
              </AccordionTrigger>
              <Text variant="caption" layout={{ marginBottom: spacing.md }}>
                Between the header and the content.
              </Text>
              <AccordionContent>
                <Text variant="secondary">The content of the section.</Text>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="above">
              <AccordionContent
                layout={{ paddingTop: spacing.lg, paddingBottom: 0 }}
              >
                <Text variant="secondary">
                  The content opens above its header.
                </Text>
              </AccordionContent>
              <AccordionTrigger>
                <AccordionTitle>Content above the header</AccordionTitle>
                <AccordionChevron />
              </AccordionTrigger>
            </AccordionItem>
            <AccordionItem value="start">
              <AccordionTrigger>
                <AccordionChevron />
                <AccordionTitle>Chevron at the start</AccordionTitle>
              </AccordionTrigger>
              <AccordionContent>
                <Text variant="secondary">The content of the section.</Text>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          <Text>This line is below the accordion.</Text>
        </Preview>
      </Section>

      <Section title="Edge cases">
        <Control label="One section, with a long title: it wraps, and no separator is drawn">
          <Preview result={describe(long)}>
            <Accordion value={long} onChange={setLong}>
              <AccordionItem value="long">
                <AccordionTrigger>
                  <AccordionTitle>
                    What happens to my order when one of the books in it is no
                    longer in stock at the warehouse?
                  </AccordionTitle>
                  <AccordionChevron />
                </AccordionTrigger>
                <AccordionContent>
                  <Text variant="secondary">
                    The other books leave without it, and it is refunded.
                  </Text>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </Preview>
        </Control>
        <Control label="Sections that come and go: a separator only between two of them">
          <FlagChips flags={shown} onChange={setShown} />
        </Control>
        <Preview result={describe(comeAndGo)}>
          <Accordion value={comeAndGo} onChange={setComeAndGo}>
            {shown.first && (
              <AccordionItem value="first">
                <AccordionTrigger>
                  <AccordionTitle>First</AccordionTitle>
                  <AccordionChevron />
                </AccordionTrigger>
                <AccordionContent>
                  <Text variant="secondary">The first content.</Text>
                </AccordionContent>
              </AccordionItem>
            )}
            {shown.second && (
              <AccordionItem value="second">
                <AccordionTrigger>
                  <AccordionTitle>Second</AccordionTitle>
                  <AccordionChevron />
                </AccordionTrigger>
                <AccordionContent>
                  <Text variant="secondary">The second content.</Text>
                </AccordionContent>
              </AccordionItem>
            )}
            {shown.third && (
              <AccordionItem value="third">
                <AccordionTrigger>
                  <AccordionTitle>Third</AccordionTitle>
                  <AccordionChevron />
                </AccordionTrigger>
                <AccordionContent>
                  <Text variant="secondary">The third content.</Text>
                </AccordionContent>
              </AccordionItem>
            )}
          </Accordion>
        </Preview>
      </Section>
    </DemoScreen>
  );
}
