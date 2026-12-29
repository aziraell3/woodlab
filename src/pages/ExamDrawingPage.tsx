import { Fragment, useMemo, useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { EXAM_TOOLS_SOURCE } from '../data/examTools';
import { FullView, Preview } from '../features/examDrawing/CadView';
import { View3D } from '../features/examDrawing/View3D';
import { buildViews, DOOR_TYPE_TEXT, DOOR_TYPES, PARTS, VIEW_KEYS, VIEW_LABEL, type DoorType, type PartId, type ViewKey } from '../features/examDrawing/model';
import '../styles/examDrawing.css';

/* 기능사 도면 — 공개과제 「소형수납장」 을 치수대로 다시 그려 CAD 처럼 확대해 봅니다 */
export default function ExamDrawingPage() {
  const [key, setKey] = useState<ViewKey>('front');
  const [type, setType] = useState<DoorType>('가');
  const [part, setPart] = useState<PartId | null>(null);
  const [full, setFull] = useState<'cad' | '3d' | null>(null);
  const views = useMemo(() => [buildViews(type)[key]], [type, key]);

  return (
    <div className="pg-drawing">
      <PageHeader title="기능사 도면" sub="가구제작기능사 공개과제 「소형수납장」 320 × 260 × 450. 공개문제 도면의 치수로 다시 그렸습니다. 단위는 mm입니다." />

      <section className="card">
        <div className="ed-bar">
          <div className="ed-seg" role="group" aria-label="도면 보기">
            {VIEW_KEYS.map((k) => <button key={k} type="button" aria-pressed={k === key} data-track={'view-' + k} onClick={() => setKey(k)}>{VIEW_LABEL[k]}</button>)}
          </div>
          <div className="ed-opens">
            <button type="button" className="ed-open" data-track="cad" onClick={() => setFull('cad')}><span aria-hidden="true">⛶</span> CAD 보기</button>
            <button type="button" className="ed-open" data-track="3d" onClick={() => setFull('3d')}><span aria-hidden="true">🧊</span> 3D 보기</button>
          </div>
        </div>
        {key === 'joint' && (
          <div className="ed-type">
            <div className="ed-seg" role="group" aria-label="문 맞춤 형">
              {DOOR_TYPES.map((t) => <button key={t} type="button" aria-pressed={t === type} data-track={'door-' + (DOOR_TYPES.indexOf(t) + 1)} onClick={() => setType(t)}>{t}형</button>)}
            </div>
            <p className="ed-text">{DOOR_TYPE_TEXT[type]}</p>
            <p className="ed-text">시험 때는 시험위원이 정해 준 형으로 문짝 네 귀퉁이를 모두 맞춥니다. 문과 몸통 사이 틈은 1mm입니다.</p>
          </div>
        )}
        <Preview views={views} part={part} onOpen={() => setFull('cad')} />
        <p className="ed-key"><span className="calc">보라색 숫자</span>는 도면에 적혀 있지 않아 다른 치수로 계산한 값입니다.{(key === 'top' || key === 'side') && ' 원본에서 주먹장마다 적힌 3은 바깥쪽과 안쪽 경계의 차이입니다. 여기서는 바깥과 안쪽을 두 줄로 나눠 적었습니다.'}</p>
      </section>

      <section className="card">
        <h2>부재 크기</h2>
        <p className="ed-text">부재를 누르면 도면에 색으로 표시합니다. 크기는 길이 × 폭 × 두께(T)이고, 18T는 두께 18mm입니다. <span className="cut">(−1mm)</span>는 재단할 때 깊이에서 뺄 수 있는 여유입니다.</p>
        <ul className="ed-parts">
          {PARTS.map((p) => (
            <li key={p.id}>
              <button type="button" aria-pressed={p.id === part} data-track="part" onClick={() => setPart(p.id === part ? null : p.id)}>
                <span className="n">{p.name} <i>× {p.qty}</i></span>
                <b className={p.calc ? 'calc' : ''}>{p.cut ? p.size.split(' × ').map((n, i) => <Fragment key={i}>{i > 0 && ' × '}{n}{i === 1 && <span className="cut">({p.cut})</span>}</Fragment>) : p.size}</b>
                <span className="g">지급 {p.given}</span>
                <span className="t">{p.note}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="ed-text">손잡이의 위치는 도면에 치수가 없어 대략 그렸습니다. 경첩은 문 위 · 아래 끝에서 80씩, 자석 빠찌링은 손잡이 쪽 문 끝에서 50 띄우는 것으로 정했습니다. 시험 당일에는 받은 도면을 따르세요. <a data-track="qnet-exam" href={EXAM_TOOLS_SOURCE.problemUrl} target="_blank" rel="noreferrer">큐넷 공개문제 원본</a></p>
      </section>

      {full === 'cad' && <FullView type={type} onType={setType} part={part} onPart={setPart} first={key} on3d={() => setFull('3d')} onClose={() => setFull(null)} />}
      {full === '3d' && <View3D type={type} onType={setType} onCad={() => setFull('cad')} onClose={() => setFull(null)} />}
    </div>
  );
}
