import SienaArt from './SienaArt';
import './siena.css';

export type Pose = 'stand' | 'wave' | 'welcome' | 'cheer';

type Props = { pose?: Pose; animate?: boolean; width?: number };

// Little Siena. Same logic as Siena.dc.html: height is always twice the width,
// eyes are closed only in the "stand" pose.
export default function Siena({ pose = 'stand', animate = true, width = 160 }: Props) {
  return (
    <SienaArt
      rootCls={'p-' + pose + (animate ? ' anim' : '')}
      w={width}
      h={width * 2}
      eyesOpen={pose !== 'stand'}
      closedEyes={pose === 'stand'}
    />
  );
}
