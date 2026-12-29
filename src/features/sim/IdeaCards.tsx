import { useState, type ReactNode } from 'react';
import { MOODS } from './kit';

/* 아이디어 단계의 공통 카드 — 쓰임 · 사람 · 이름과 느낌 */

export function UseCard<K extends string>({ title, uses, value, onPick, children }: { title: string; uses: { key: K; name: string; what: string }[]; value: K; onPick: (k: K) => void; children?: ReactNode }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <div className="mc-uses" role="group" aria-label="쓰임">
        {uses.map((u) => <button key={u.key} type="button" aria-pressed={u.key === value} data-track="use" onClick={() => onPick(u.key)}><b>{u.name}</b><span>{u.what}</span></button>)}
      </div>
      {children}
    </section>
  );
}

export interface BodyField<K extends string> { key: K; name: string; how: string; min: number; max: number }

export function PersonCard<K extends string>({ title, height, fields, measured, guess, onChange }: {
  title: string;
  height: number;
  fields: BodyField<K>[];
  measured: Partial<Record<K, number>>;
  /** 키로 어림한 값 */
  guess: Record<K, number>;
  onChange: (v: { height?: number; measured?: Partial<Record<K, number>> }) => void;
}) {
  const measure = (k: K, v: number | undefined) => {
    const next = { ...measured };
    if (v == null) delete next[k]; else next[k] = v;
    onChange({ measured: next });
  };
  return (
    <section className="card">
      <h2>{title}</h2>
      <div className="mc-height">
        <label htmlFor="mc-h">키</label><b>{height / 10}<small>cm</small></b>
        <input id="mc-h" type="range" min={900} max={2000} step={10} value={height} data-track="height" onChange={(e) => onChange({ height: Number(e.target.value) })} />
      </div>
      <details>
        <summary data-track="measure">직접 잰 치수 넣기</summary>
        <p className="mc-note">비워 두면 키에 비율을 곱한 어림값(회색 숫자)을 씁니다. 사람마다 다르니 만들기 전에는 재서 넣으세요.</p>
        {fields.map((f) => (
          <label className="mc-field" key={f.key}>
            <span><b>{f.name}</b>{f.how}</span>
            <MeasureInput value={measured[f.key]} guess={guess[f.key]} min={f.min} max={f.max} onCommit={(v) => measure(f.key, v)} />mm
          </label>
        ))}
      </details>
    </section>
  );
}

interface About { name: string; moods: string[]; memo: string }
export function AboutCard({ title, idea, nameHint, memoHint, onChange }: { title: string; idea: About; nameHint: string; memoHint: string; onChange: (v: Partial<About>) => void }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      <label className="mc-text">이름<input value={idea.name} maxLength={30} placeholder={nameHint} onChange={(e) => onChange({ name: e.target.value })} /></label>
      <div className="mc-text">느낌
        <div className="mc-moods" role="group" aria-label="느낌">
          {MOODS.map((m) => {
            const on = idea.moods.includes(m);
            return <button key={m} type="button" aria-pressed={on} data-track="mood" onClick={() => onChange({ moods: on ? idea.moods.filter((x) => x !== m) : [...idea.moods, m] })}>{m}</button>;
          })}
        </div>
      </div>
      <label className="mc-text">떠오른 생각<textarea rows={8} maxLength={2000} value={idea.memo} placeholder={memoHint} onChange={(e) => onChange({ memo: e.target.value })} /></label>
    </section>
  );
}

/* 치는 동안은 그대로 두고, 칸을 벗어날 때 범위에 맞춰 저장 */
function MeasureInput({ value, guess, min, max, onCommit }: { value?: number; guess: number; min: number; max: number; onCommit: (v: number | undefined) => void }) {
  const [text, setText] = useState(value?.toString() ?? '');
  const commit = () => {
    const n = Number(text);
    const v = text.trim() && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : undefined;
    setText(v?.toString() ?? '');
    onCommit(v);
  };
  return <input inputMode="numeric" value={text} placeholder={String(guess)} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === 'Enter') commit(); }} />;
}
