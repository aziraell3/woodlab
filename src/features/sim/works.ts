import { useEffect, useMemo, useState } from 'react';

/* 시뮬레이터 공용 저장 — 나만의 의자 · 협탁 · 테이블처럼 「나만의 ○○」 화면이 모두 이것을 씁니다.
 *
 * 화면 하나를 더하려면 SimKind 를 하나 적고 useWorks(kind) 와 <WorkBar> · <WorkHistory> 를 붙입니다.
 *   쓰던 것(draft)  고칠 때마다 저절로 남음 — 화면을 닫아도 이어서 씀
 *   저장(save)      「저장」을 누를 때마다 히스토리에 한 줄. 앞의 저장을 덮어쓰지 않음
 *   작품(work)      의자 하나. 같은 의자의 저장들이 work 값으로 묶임
 * 모두 이 브라우저(localStorage)에만 있습니다. */

export interface SimStep<T> {
  key: string;
  name: string;
  /** 이 단계가 맡는 자료. 빈 자료와 다르면 「적음」, 앞 저장과 다르면 「바뀜」 */
  part: (data: T) => unknown;
}

export interface SimKind<T> {
  /** 저장 이름표. 한 번 쓰면 바꾸지 않습니다 — 바꾸면 저장한 것을 찾지 못합니다 */
  key: string;
  /** 의자 · 협탁 · 테이블 */
  noun: string;
  /** 저장된 값을 확인해 읽기. 모르는 값이나 빈 칸은 기본값으로 */
  read: (v: unknown) => T;
  title: (data: T) => string;
  steps: readonly SimStep<T>[];
  /** 이 공용 저장을 쓰기 전의 localStorage 이름 */
  oldKey?: string;
}

export interface Save<T> { id: string; work: string; at: number; note: string; auto: boolean; data: T }
export interface WorkGroup<T> { work: string; title: string; saves: Save<T>[] }
interface Draft<T> { work: string; base: string | null; data: T }

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const parse = (key: string): unknown => { try { return JSON.parse(localStorage.getItem(key) ?? 'null'); } catch { return null; } };
const put = (key: string, v: unknown): boolean => { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; } };

export const filledSteps = <T,>(kind: SimKind<T>, data: T) => {
  const empty = kind.read({});
  return kind.steps.filter((s) => !same(s.part(data), s.part(empty)));
};
export const changedSteps = <T,>(kind: SimKind<T>, now: T, before: T) => kind.steps.filter((s) => !same(s.part(now), s.part(before)));

function readSaves<T>(kind: SimKind<T>): Save<T>[] {
  const v = parse(`wb-sim-${kind.key}`);
  if (!Array.isArray(v)) return [];
  return (v as Partial<Save<unknown>>[])
    .filter((s) => s && typeof s.id === 'string' && typeof s.work === 'string' && typeof s.at === 'number')
    .map((s) => ({ id: s.id!, work: s.work!, at: s.at!, note: typeof s.note === 'string' ? s.note : '', auto: s.auto === true, data: kind.read(s.data) }));
}

function readDraft<T>(kind: SimKind<T>): Draft<T> {
  const v = parse(`wb-sim-${kind.key}-draft`) as Partial<Draft<unknown>> | null;
  if (v && typeof v.work === 'string') return { work: v.work, base: typeof v.base === 'string' ? v.base : null, data: kind.read(v.data) };
  return { work: newId(), base: null, data: kind.read((kind.oldKey && parse(kind.oldKey)) || {}) };
}

export function useWorks<T>(kind: SimKind<T>) {
  const [draft, setDraft] = useState(() => readDraft(kind));
  const [saves, setSaves] = useState(() => readSaves(kind));
  const [draftFailed, setDraftFailed] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null);

  useEffect(() => { setDraftFailed(!put(`wb-sim-${kind.key}-draft`, draft)); }, [kind, draft]);

  /* 다른 탭에서 저장하거나 지운 것도 바로 보이게 */
  useEffect(() => {
    const sync = (e: StorageEvent) => { if (e.key === `wb-sim-${kind.key}`) setSaves(readSaves(kind)); };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [kind]);

  const base = saves.find((s) => s.id === draft.base);
  const dirty = useMemo(() => !same(draft.data, base ? base.data : kind.read({})), [draft.data, base, kind]);

  /* 저장소를 다시 읽고 고쳐 씀 — 다른 탭의 저장을 지우지 않으려고 */
  const write = (change: (list: Save<T>[]) => Save<T>[]): boolean => {
    const list = change(readSaves(kind));
    if (!put(`wb-sim-${kind.key}`, list)) {
      setMessage({ text: '저장하지 못했습니다. 이 브라우저의 저장 공간이 찼을 수 있습니다. 히스토리에서 안 쓰는 저장을 지우고 다시 해 보세요.', bad: true });
      return false;
    }
    setSaves(list);
    return true;
  };
  const add = (note: string, auto: boolean): string | null => {
    const s: Save<T> = { id: newId(), work: draft.work, at: Date.now(), note: note.trim(), auto, data: draft.data };
    return write((list) => [...list, s]) ? s.id : null;
  };

  /* 다른 것을 열기 전에 — 저장 안 한 내용이 있으면 먼저 히스토리에 남김. 못 남기면 열지 않음 */
  const leave = (next: Draft<T>): boolean => {
    if (dirty && !add('', true)) return false;
    setMessage(dirty ? { text: '열려 있던 내용은 히스토리에 자동으로 저장했습니다.' } : null);
    setDraft(next);
    return true;
  };

  const groups: WorkGroup<T>[] = useMemo(() => {
    const by = new Map<string, Save<T>[]>();
    for (const s of [...saves].sort((a, b) => b.at - a.at)) by.set(s.work, [...(by.get(s.work) ?? []), s]);
    return [...by].map(([work, list]) => ({ work, saves: list, title: kind.title(list[0].data) || `이름 없는 ${kind.noun}` }));
  }, [saves, kind]);

  return {
    kind, groups, dirty, message, draftFailed,
    data: draft.data,
    work: draft.work,
    base: base ?? null,
    count: saves.length,
    blank: filledSteps(kind, draft.data).length === 0,
    change: (f: (data: T) => T) => { setMessage(null); setDraft((d) => ({ ...d, data: f(d.data) })); },
    save: (note: string): boolean => {
      const id = add(note, false);
      if (!id) return false;
      setMessage(null);
      setDraft((d) => ({ ...d, base: id }));
      return true;
    },
    open: (s: Save<T>) => leave({ work: s.work, base: s.id, data: s.data }),
    fresh: () => leave({ work: newId(), base: null, data: kind.read({}) }),
    remove: (id: string) => write((list) => list.filter((s) => s.id !== id)),
  };
}

export type Works<T> = ReturnType<typeof useWorks<T>>;
