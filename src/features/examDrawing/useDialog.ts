import { useEffect, useRef, type RefObject } from 'react';

/** 화면 전체를 덮는 창 — 뒤 화면 스크롤 잠금, Esc 닫기, Tab 가두기, 닫으면 원래 자리로 초점 */
export function useDialog(dialog: RefObject<HTMLElement | null>, onClose: () => void, onKey: (key: string) => void) {
  const act = useRef({ onClose, onKey });
  useEffect(() => { act.current = { onClose, onKey }; });
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { act.current.onClose(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key !== 'Tab') { act.current.onKey(e.key); return; }
      const all = [...(dialog.current?.querySelectorAll<HTMLElement>('button,input') ?? [])];
      const at = all.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey ? at <= 0 : at === all.length - 1) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0]?.focus(); }
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = overflow; before?.focus(); };
  }, [dialog]);
}
