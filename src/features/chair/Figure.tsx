import { Dim, Paper, Shapes, type PaperProps } from '../sim/Drawing';
import type { View } from '../sim/kit';
import { sideGeometry, totalHeight, type Body, type SizeKey, type Sizes } from './model';
import { PersonFront, PersonSide } from './Person';
import { buildSpecs, structure, thickOf, type Build } from './structure';

/* 의자와 앉은 사람을 같은 축척으로 그립니다. 1칸 = 1mm, 화면 y = −높이 */

/* 의자 — 「구조 · 짜임」과 같은 부재 모양. 가려진 부재는 뺌 */
function ChairBody({ view, body, sizes, build }: { view: View; body: Body; sizes: Sizes; build: Build }) {
  return <Shapes list={structure(body, sizes, thickOf(buildSpecs(body, sizes, build), build), build).shapes} view={view} />;
}

interface Props extends PaperProps {
  view: View;
  body: Body;
  sizes: Sizes;
  build: Build;
  person?: boolean;
  chair?: boolean;
  dims?: boolean;
  ghost?: boolean;
  active?: SizeKey | null;
  bad?: SizeKey[];
}

export function Figure({ view, body, sizes: s, build, person = true, chair = true, dims, ghost, active, bad = [], children, ...paper }: Props) {
  const g = sideGeometry(body, s), total = totalHeight(body, s);
  const top = Math.ceil((Math.max(g.headTop, total) + 60) / 100) * 100;
  const left = view === 'side' ? -500 : -550, width = view === 'side' ? 1350 : 1100;
  /* 발끝 앞에 뜬 높이, 그 앞에 앉는 높이 */
  const toe = g.ankle.x + 0.12 * body.height, hx = Math.max(g.seatFront.x + 250, toe + 130);
  const d = (k: SizeKey) => ({ on: active === k, bad: bad.includes(k) });
  const Person = view === 'side' ? PersonSide : PersonFront;

  const over = (
    <>
      {dims && view === 'side' && (
        <>
          <Dim x1={hx} x2={hx} y1={0} y2={s.seatH} text={`${s.seatH}`} {...d('seatH')} />
          <Dim x1={0} x2={g.seatFront.x} y1={-40} y2={-40} text={`${s.seatD}`} {...d('seatD')} />
          {s.backH > 0 && <Dim x1={-260} x2={-260} y1={g.seatBack.y} y2={g.backTop.y} text={`${s.backH}`} {...d('backH')} />}
          <Dim x1={-400} x2={-400} y1={0} y2={total} text={`전체 ${total}`} />
          {s.armH > 0 && <Dim x1={g.seatFront.x + 130} x2={g.seatFront.x + 130} y1={s.seatH} y2={s.seatH + s.armH} text={`${s.armH}`} {...d('armH')} />}
          {s.backH > 0 && <text className={'mc-angle' + (active === 'backAngle' ? ' on' : '') + (bad.includes('backAngle') ? ' bad' : '')} x={-60} y={-g.seatBack.y + 75}>{s.backAngle}°</text>}
          {g.sole > 15 && <Dim x1={toe + 50} x2={toe + 50} y1={0} y2={g.sole} text={`${Math.round(g.sole)}`} bad />}
        </>
      )}
      {dims && view === 'front' && <Dim x1={-s.seatW / 2} x2={s.seatW / 2} y1={-40} y2={-40} text={`${s.seatW}`} {...d('seatW')} />}
      {children}
    </>
  );

  return (
    <Paper left={left} width={width} top={top} over={over} {...paper}>
      {view === 'front' && chair && <g className={ghost ? 'mc-ghost' : undefined}><ChairBody view={view} body={body} sizes={s} build={build} /></g>}
      {person && <Person body={body} sizes={s} />}
      {view === 'side' && chair && <g className={ghost ? 'mc-ghost' : undefined}><ChairBody view={view} body={body} sizes={s} build={build} /></g>}
    </Paper>
  );
}
