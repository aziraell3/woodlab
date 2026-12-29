import { fitOf, type Spec } from './kit';

/* 치수 한 줄 — 이름 · ± · 막대(초록 띠가 맞는 범위) · 판정. 모든 가구의 사이즈와 구조 단계가 함께 씁니다 */
export function SizeRow<K extends string>({ spec: s, value: v, ok, track, onChange, onActive }: {
  spec: Spec<K>;
  value: number;
  /** 맞을 때의 말 */
  ok: string;
  /** 통계 코드 앞부분 — size-step · build-step */
  track: string;
  /** null = 추천값으로 */
  onChange: (v: number | null) => void;
  onActive?: (k: K | null) => void;
}) {
  const fit = fitOf(s, v), pct = (n: number) => ((n - s.min) / (s.max - s.min)) * 100;
  const lo = Math.max(s.min, s.lo), hi = Math.min(s.max, s.hi);
  return (
    <div className={'mc-row ' + fit} onPointerEnter={() => onActive?.(s.key)} onPointerLeave={() => onActive?.(null)} onFocus={() => onActive?.(s.key)} onBlur={() => onActive?.(null)}>
      <div className="top">
        <span className="n">{s.name}<small>{s.why}</small></span>
        <button type="button" aria-label={s.name + ' 줄이기'} disabled={v <= s.min} data-track={track + '-step'} onClick={() => onChange(v - s.step)}>−</button>
        <b>{v}<small>{s.unit}</small></b>
        <button type="button" aria-label={s.name + ' 늘리기'} disabled={v >= s.max} data-track={track + '-step'} onClick={() => onChange(v + s.step)}>+</button>
      </div>
      <div className="track">
        <span className="band" style={{ left: `calc(9px + (100% - 18px) * ${pct(lo) / 100})`, width: `calc((100% - 18px) * ${(pct(hi) - pct(lo)) / 100})` }} />
        <input type="range" aria-label={s.name} min={s.min} max={s.max} step={s.step} value={v} data-track={track + '-slide'} onChange={(e) => onChange(Number(e.target.value))} />
      </div>
      <div className="say">
        <span>{fit === 'ok' ? ok : fit === 'low' ? s.low : s.high}</span>
        {v !== s.rec && <button type="button" className="mc-link" data-track={track + '-reset'} onClick={() => onChange(null)}>추천 {s.rec}{s.unit}</button>}
      </div>
    </div>
  );
}

/* 고친 값만 남기기 — 추천값과 같으면 지움 */
export function withSize<K extends string>(own: Partial<Record<K, number>>, s: Spec<K>, v: number | null): Partial<Record<K, number>> {
  const next = { ...own };
  if (v == null || v === s.rec) delete next[s.key]; else next[s.key] = Math.min(s.max, Math.max(s.min, v));
  return next;
}
