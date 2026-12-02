import HouseArt, { type SlotView } from './HouseArt';
import type { Pose } from '../siena/Siena';
import { SLOTS } from '../../shared/content';
import './house.css';

export type Numbering = 'Sketch order' | 'In order';

type Props = {
  today: number;
  opened?: Record<number, boolean>;
  numbering?: Numbering;
  doorOpen?: boolean;
  mini?: boolean;
  wobbly?: boolean;
  ink?: string;
  wig?: number | null;
  chrOut?: boolean;
  pose?: Pose;
  onPick?: (day: number) => void;
  onDoor?: () => void;
};

// The house, with the same window-state rules as House.dc.html.
export default function House(p: Props) {
  const today = Math.min(25, Math.max(3, p.today));
  const opened = p.opened ?? {};
  const inOrder = p.numbering === 'In order';
  const s: Record<string, SlotView> = {};
  for (const sl of SLOTS) {
    const day = inOrder ? sl.inOrderDay : sl.sketchDay;
    const open = !!opened[day];
    const isToday = day === today && !open;
    const ready = day < today && !open;
    let cls = 'win';
    if (open) cls += ' open';
    if (isToday) cls += ' today';
    if (ready) cls += ' catch';
    if (p.wig === day) cls += ' wig';
    const state = day > today ? 'locked' : isToday ? 'opens today, tap to open' : open ? 'opened' : 'ready to open';
    s[sl.slot] = { cls, num: String(day), label: 'Window ' + day + ', ' + state, pick: () => p.onPick?.(day) };
  }
  let rootCls = p.mini ? 'mini' : '';
  if (p.doorOpen) rootCls += ' dopen';
  return (
    <HouseArt
      s={s}
      rootCls={rootCls}
      ink={p.ink ?? '#2E2724'}
      wob={p.wobbly === false ? 'none' : 'url(#wob)'}
      chrCls={p.chrOut ? 'chr out' : 'chr'}
      pose={p.pose ?? (p.chrOut ? 'wave' : 'stand')}
      showChr={!p.mini}
      interactive={!p.mini}
      door={() => p.onDoor?.()}
    />
  );
}
