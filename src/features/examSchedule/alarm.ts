import { useEffect, useRef, useState } from 'react';

/* 계획 시간이 되면 알림 — 소리(파일 없이 만든 신호음), 진동, 브라우저 알림 */
let ctx: AudioContext | null = null;
/** 소리는 화면을 한 번 눌러야 켤 수 있으므로 버튼을 누를 때 부릅니다 */
export function wakeSound(): AudioContext | null {
  try { ctx ??= new AudioContext(); if (ctx.state !== 'running') void ctx.resume(); } catch { return null; }
  return ctx;
}

/** delay 초 뒤에 「띠링」 세 번. 미리 예약하므로 다른 탭을 보고 있어도 제때 울립니다. 돌려준 함수로 취소 */
export function chime(delay = 0): () => void {
  const ac = wakeSound();
  if (!ac) return () => {};
  const nodes = [0, 0.9, 1.8].flatMap((t) => [[t, 784], [t + 0.22, 1047]]).map(([t, hz]) => {
    const at = ac.currentTime + delay + t, osc = ac.createOscillator(), vol = ac.createGain();
    osc.frequency.value = hz;
    vol.gain.setValueAtTime(0, at);
    vol.gain.linearRampToValueAtTime(0.35, at + 0.02);
    vol.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
    osc.connect(vol).connect(ac.destination);
    osc.start(at);
    osc.stop(at + 0.55);
    return osc;
  });
  return () => { for (const n of nodes) { try { n.stop(); } catch { /* 이미 끝남 */ } n.disconnect(); } };
}

export const canNotify = () => typeof Notification !== 'undefined';

interface Target { name: string; min: number; /** 계획 시간에 닿는 때(ms) */ due: number }

/** 재는 공정이 계획 시간에 닿는 순간 한 번 알립니다. 이미 지난 것은 다시 울리지 않습니다 */
export function useAlarm(target: Target | null, sound: boolean, notify: boolean) {
  const { name = '', min = 0, due = 0 } = target ?? {};
  const [unlocked, setUnlocked] = useState(false);

  /* 재는 중에 새로 열었을 때 — 화면을 처음 누르는 순간 소리를 켬 */
  useEffect(() => {
    const on = () => { wakeSound(); setUnlocked(true); };
    window.addEventListener('pointerdown', on, { once: true });
    window.addEventListener('keydown', on, { once: true });
    return () => { window.removeEventListener('pointerdown', on); window.removeEventListener('keydown', on); };
  }, []);

  useEffect(() => {
    const wait = due - Date.now();
    if (!due || wait <= 0 || !sound || !unlocked) return;
    const cancel = chime(wait / 1000);
    /* 울리는 도중에 화면이 바뀌어도 끝까지 울리게, 시작 전일 때만 취소 */
    return () => { if (Date.now() < due) cancel(); };
  }, [due, sound, unlocked]);

  useEffect(() => {
    const wait = due - Date.now();
    if (!due || wait <= 0) return;
    const t = setTimeout(() => {
      if (sound) navigator.vibrate?.([300, 150, 300, 150, 300]);
      if (notify && canNotify() && Notification.permission === 'granted') {
        try { new Notification(`${name} 계획 시간이 끝났습니다`, { body: `계획한 ${min}분이 지났습니다.`, tag: 'exam-schedule' }); } catch { /* 휴대폰 크롬은 이 방식의 알림을 막음 */ }
      }
    }, wait);
    return () => clearTimeout(t);
  }, [due, name, min, sound, notify]);

  /* 재는 동안 휴대폰 화면이 꺼지면 소리도 멈추므로 화면을 켜 둠 */
  const lock = useRef<WakeLockSentinel | null>(null);
  const awake = due > 0;
  useEffect(() => {
    if (!awake || !('wakeLock' in navigator)) return;
    let off = false;
    const hold = async () => {
      if (document.visibilityState !== 'visible') return;
      try { const l = await navigator.wakeLock.request('screen'); if (off) void l.release(); else lock.current = l; } catch { /* 배터리 절약 등으로 거절될 수 있음 */ }
    };
    void hold();
    document.addEventListener('visibilitychange', hold);
    return () => { off = true; document.removeEventListener('visibilitychange', hold); void lock.current?.release(); lock.current = null; };
  }, [awake]);
}
