import { Avatar } from '../lib/ui/avatar';
import { DemoScreen } from '../components/organisms/DemoScreen';
import { Example } from '../components/molecules/Example';
import { Row } from '../components/atoms/Row';
import maya from '../assets/images/maya.png';

/** The Avatar screen: a picture and the fallback, in both sizes. */
export function AvatarScreen() {
  return (
    <DemoScreen
      title="Avatar"
      description="Round picture of a person. Without a source, it shows the fallback on a muted circle."
    >
      <Example caption="source: a picture, size normal (the default) and large">
        <Row>
          <Avatar source={maya} />
          <Avatar source={maya} size="large" />
        </Row>
      </Example>

      <Example caption="fallback: initials when there is no source">
        <Row>
          <Avatar fallback="MA" />
          <Avatar fallback="MA" size="large" />
        </Row>
      </Example>

      <Example caption="source and fallback: the source wins">
        <Avatar source={maya} fallback="MA" />
      </Example>

      <Example caption="No source and no fallback: an empty circle">
        <Row>
          <Avatar />
          <Avatar size="large" />
        </Row>
      </Example>
    </DemoScreen>
  );
}
