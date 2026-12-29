import { useEffect, useMemo, useRef, useState } from 'react';

/* 시뮬레이터 공용 저장 — 「나만의 가구」의 의자 · 테이블 · 협탁 · AV장 화면이 모두 이것을 씁니다.
 *
 * 화면 하나를 더하려면 SimKind 를 하나 적고 useWorks(kind) 와 <WorkBar> 를 붙인 뒤, pages/SimHistoryPage.tsx 에 한 줄을 더합니다.
 *   쓰던 것(draft)  고칠 때마다 저절로 남음 — 화면을 닫아도 이어서 씀
 *   저장(save)      히스토리의 한 줄. 저장 메모가 이름 — 메모를 그대로 두고 저장하면 그 줄을 덮어쓰고, 바꾸면 새 줄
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
  /** menu.ts 의 칸 이름 — 히스토리에서 불러오면 이 화면으로 넘어감 */
  slug: string;
  /** 의자 · 협탁 · 테이블 */
  noun: string;
  /** 저장된 값을 확인해 읽기. 모르는 값이나 빈 칸은 기본값으로 */
  read: (v: unknown) => T;
  title: (data: T) => string;
  steps: readonly SimStep<T>[];
  /** 이 공용 저장을 쓰기 전의 localStorage 이름 */
  oldKey?: string;
}

/** 히스토리에서 화면으로 넘어갈 때 함께 보내는 것 — 열 단계, 쓰던 내용을 자동 저장했는지 */
export interface OpenState { step?: string; kept?: boolean }
const KEPT = '열려 있던 내용은 히스토리에 자동으로 저장했습니다.';

export interface Save<T> { id: string; work: string; at: number; note: string; auto: boolean; data: T }
export interface WorkGroup<T> { work: string; title: string; saves: Save<T>[] }
/** base = 불러왔거나 마지막에 저장한 줄, note = 메모 칸의 글. named 가 없으면 메모를 채워 두지 않던 때의 것 */
interface Draft<T> { work: string; base: string | null; data: T; note: string; named: true }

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
  if (v && typeof v.work === 'string') {
    const base = typeof v.base === 'string' ? v.base : null, note = typeof v.note === 'string' ? v.note : '';
    const old = !v.named && !note ? readSaves(kind).find((s) => s.id === base)?.note : undefined;
    return { work: v.work, base, data: kind.read(v.data), note: old ?? note, named: true };
  }
  return { work: newId(), base: null, data: kind.read((kind.oldKey && parse(kind.oldKey)) || {}), note: '', named: true };
}

export function useWorks<T>(kind: SimKind<T>, kept = false) {
  const [draft, setDraft] = useState(() => readDraft(kind));
  const [saves, setSaves] = useState(() => readSaves(kind));
  const [opened, setOpened] = useState(0);
  const [draftFailed, setDraftFailed] = useState(false);
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(kept ? { text: KEPT } : null);

  /* 이 탭에서 고친 것만 적음. 저장소에서 읽어 온 것(stored)을 되적으면 두 탭이 서로 끝없이 고쳐 씀 */
  const stored = useRef(draft), latest = useRef(draft);
  useEffect(() => {
    latest.current = draft;
    if (draft !== stored.current) setDraftFailed(!put(`wb-sim-${kind.key}-draft`, draft));
  }, [kind, draft]);

  /* 다른 탭에서 저장하거나 고친 것도 바로 따라감 — 묵은 내용으로 덮어쓰지 않게 */
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key === `wb-sim-${kind.key}`) setSaves(readSaves(kind));
      if (e.key !== `wb-sim-${kind.key}-draft` || !e.newValue) return;
      const d = readDraft(kind);
      if (same(d, latest.current)) return;
      stored.current = latest.current = d;
      setDraft(d);
      setOpened((n) => n + 1);
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [kind]);

  const base = saves.find((s) => s.id === draft.base);
  const changed = useMemo(() => !same(draft.data, base ? base.data : kind.read({})), [draft.data, base, kind]);
  const note = draft.note.trim(), renamed = note !== (base?.note ?? '');
  /* 메모만 바꿔도 저장할 것이 있는 것 */
  const dirty = changed || renamed;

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
  const add = (auto: boolean): string | null => {
    const s: Save<T> = { id: newId(), work: draft.work, at: Date.now(), note, auto, data: draft.data };
    return write((list) => [...list, s]) ? s.id : null;
  };

  /* 다른 것을 열기 전에 — 저장 안 한 내용이 있으면 먼저 히스토리에 남김. 못 남기면 열지 않음 */
  const leave = (next: Draft<T>): boolean => {
    /* 덮어쓰기는 직접 누를 때만. 여기서는 늘 새 줄로 남김. 메모를 지우기만 한 것은 남길 것이 없음 */
    const keep = changed || (renamed && note !== '');
    if (keep && !add(true)) return false;
    /* 바로 다른 화면으로 넘어가도 남도록 여기서 적어 둠 */
    if (!put(`wb-sim-${kind.key}-draft`, next)) {
      setMessage({ text: '열지 못했습니다. 이 브라우저의 저장 공간이 찼을 수 있습니다. 안 쓰는 저장을 지우고 다시 해 보세요.', bad: true });
      return false;
    }
    setMessage(keep ? { text: KEPT } : null);
    setDraft(next);
    setOpened((n) => n + 1);
    return true;
  };

  const groups: WorkGroup<T>[] = useMemo(() => {
    const by = new Map<string, Save<T>[]>();
    for (const s of [...saves].sort((a, b) => b.at - a.at)) by.set(s.work, [...(by.get(s.work) ?? []), s]);
    return [...by].map(([work, list]) => ({ work, saves: list, title: kind.title(list[0].data) || `이름 없는 ${kind.noun}` }));
  }, [saves, kind]);

  return {
    kind, groups, dirty,
    /** 저장하면 지금 줄을 덮어씀 */
    overwrites: Boolean(base) && !renamed,
    /** 다른 것을 열면 자동 저장될 내용이 있음 */
    unsaved: changed || (renamed && note !== ''),
    message, draftFailed,
    data: draft.data,
    work: draft.work,
    /** 다른 것을 열 때마다 바뀜 — 입력칸을 새로 그리는 key */
    opened,
    base: base ?? null,
    count: saves.length,
    blank: filledSteps(kind, draft.data).length === 0,
    change: (f: (data: T) => T) => { setMessage(null); setDraft((d) => ({ ...d, data: f(d.data) })); },
    note: draft.note,
    setNote: (note: string) => setDraft((d) => ({ ...d, note })),
    save: () => {
      let id: string | null;
      if (base && !renamed) {
        const s: Save<T> = { ...base, at: Date.now(), auto: false, data: draft.data };
        id = write((list) => [...list.filter((x) => x.id !== s.id), s]) ? s.id : null;
      } else id = add(false);
      if (!id) return;
      setMessage(null);
      setDraft((d) => ({ ...d, base: id, note }));
    },
    open: (s: Save<T>) => leave({ work: s.work, base: s.id, data: s.data, note: s.note, named: true }),
    fresh: () => leave({ work: newId(), base: null, data: kind.read({}), note: '', named: true }),
    remove: (id: string) => write((list) => list.filter((s) => s.id !== id)),
  };
}

export type Works<T> = ReturnType<typeof useWorks<T>>;
