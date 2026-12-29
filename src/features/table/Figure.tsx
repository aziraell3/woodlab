import { PersonFront, PersonSide } from '../chair/Person';
import { buildSpecs as chairThick, EMPTY_BUILD, structure as chairStructure, thickOf as chairThickOf } from '../chair/structure';
import { Dim, Paper, Shapes, type PaperProps } from '../sim/Drawing';
import type { View } from '../sim/kit';
import { perSide, placeUser, type Idea, type SizeKey, type Sizes } from './model';
import { buildSpecs, legRoom, structure, thickOf, type Build } from './structure';

/* 테이블과 쓰는 사람을 같은 축척으로 그립니다. 옆모습은 앞 모서리가, 앞모습은 가운데가 x = 0 */

interface Props extends PaperProps {
  view: View;
  idea: Idea;
  sizes: Sizes;
  build: Build;
  person?: boolean;
  table?: boolean;
  dims?: boolean;
  ghost?: boolean;
  active?: SizeKey | null;
  bad?: SizeKey[];
}

export function Figure({ view, idea, sizes: s, build, person = true, table = true, dims, ghost, active, bad = [], children, ...paper }: Props) {
  const u = placeUser(idea, s), thick = thickOf(buildSpecs(idea.use, u, s, build), build), both = idea.use === 'dining', n = perSide(idea);
  const top = Math.ceil((Math.max(person ? u.top : 0, s.height) + 60) / 100) * 100;
  /* 두 그림의 폭을 같게 잡아 축척을 맞춤 */
  const edge = person ? Math.max(0, -(u.at + u.back)) : 0, sideW = s.depth + edge * (both ? 2 : 1), wide = Math.ceil((Math.max(sideW, s.width) + 540) / 100) * 100;
  const mid = view === 'front' ? 0 : both ? s.depth / 2 : (s.depth - edge) / 2, left = mid - wide / 2;
  const d = (k: SizeKey) => ({ on: active === k, bad: bad.includes(k) });

  /* 의자는 추천 치수로 만든 보기 — 팔꿈치 자리를 빌려 쓴 armH 는 빼고 그림 */
  const seat = () => {
    if (!u.chair) return null;
    const c = u.chair.sizes;
    return <g className="mc-seat"><Shapes list={chairStructure(u.body, c, chairThickOf(chairThick(u.body, c, EMPTY_BUILD), EMPTY_BUILD), EMPTY_BUILD).shapes} view={view} /></g>;
  };
  const room = legRoom(s, thick), sit = <g transform={`translate(${u.at} 0)`}>{seat()}<PersonSide body={u.body} sizes={u.chairSizes} stand={u.pose} /></g>;
  const gap = Math.min(s.width / n, 700);

  const over = (
    <>
      {dims && view === 'side' && (
        <>
          <Dim x1={mid + wide / 2 - 70} x2={mid + wide / 2 - 70} y1={0} y2={s.height} text={`${s.height}`} {...d('height')} />
          <Dim x1={0} x2={s.depth} y1={-40} y2={-40} text={`${s.depth}`} {...d('depth')} />
          {u.thighTop > 0 && <Dim x1={mid + wide / 2 - 200} x2={mid + wide / 2 - 200} y1={0} y2={room} text={`무릎 ${room}`} bad={room < u.thighTop} />}
        </>
      )}
      {dims && view === 'front' && (
        <>
          <Dim x1={-s.width / 2} x2={s.width / 2} y1={-40} y2={-40} text={`${s.width}`} {...d('width')} />
          {s.over > 0 && <Dim x1={s.width / 2 - s.over} x2={s.width / 2} y1={s.height + 60} y2={s.height + 60} text={`${s.over}`} above {...d('over')} />}
        </>
      )}
      {children}
    </>
  );

  return (
    <Paper left={left} width={wide} top={top} over={over} {...paper}>
      {person && (view === 'side'
        ? <>{sit}{both && <g transform={`translate(${s.depth} 0) scale(-1 1)`}>{sit}</g>}</>
        : Array.from({ length: n }, (_, i) => <g key={i} transform={`translate(${(i - (n - 1) / 2) * gap} 0)`}><PersonFront body={u.body} sizes={u.chairSizes} stand={u.pose} /></g>))}
      {table && <g className={ghost ? 'mc-ghost' : undefined}><Shapes list={structure(idea.use, s, thick, build).shapes} view={view} /></g>}
    </Paper>
  );
}
