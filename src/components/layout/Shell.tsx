import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { workbench } from '../../data/workbench';
import { Sidebar } from './Sidebar';
import { useCurrentCell } from './useCurrentCell';

const MENU_KEY = 'wb-menu-off';
function menuOff(): boolean {
  try { return localStorage.getItem(MENU_KEY) === '1'; } catch { return false; }
}

/* 작업대 틀 — 왼쪽 메뉴 · 머리줄 · 「이 화면 고치고 싶어요」 · 바닥글. 화면 본문은 <Outlet /> 자리에 */
export function Shell() {
  const here = useCurrentCell();
  const { pathname, hash, key } = useLocation();
  const navigate = useNavigate();
  const [fixOpen, setFixOpen] = useState(false);
  /* 메뉴 — off: 화면 목록을 접고 영역 띠만 남김(이 브라우저에 기억) · peek: 접은 채 영역을 눌러 목록을 잠깐 띄움 */
  const [off, setOff] = useState(menuOff);
  const [peek, setPeek] = useState(false);
  const owner = workbench.owner;

  const fold = (v: boolean) => {
    setOff(v);
    setPeek(false);
    try { localStorage.setItem(MENU_KEY, v ? '1' : '0'); } catch { /* 저장이 막혀도 접기는 됨 */ }
  };

  /* 화면을 고르면 띄운 목록을 닫음 */
  useEffect(() => { setPeek(false); }, [key]);

  useEffect(() => {
    if (!peek) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setPeek(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [peek]);

  useEffect(() => {
    setFixOpen(false);
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className={'layout' + (off ? ' menu-off' : '') + (off && peek ? ' menu-peek' : '')}>
      <Sidebar folded={off} peek={peek} onPeek={setPeek} />
      {off && peek && <div className="menu-back" onClick={() => setPeek(false)} />}
      <div className="main">
        <div className="topbar">
          <div className="left">
            <button className="menu-btn" type="button" aria-label={off ? '메뉴 펼치기' : '메뉴 접기'} title={off ? '메뉴 펼치기' : '메뉴 접기'} aria-expanded={!off} data-track="fold" onClick={() => fold(!off)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={'M4 5h16v14H4zM9.5 5v14' + (off ? 'M13.5 9.5L16 12l-2.5 2.5' : 'M16 9.5L13.5 12l2.5 2.5')} /></svg>
            </button>
            <button className="back" type="button" data-track="back" onClick={() => navigate(-1)}>‹ 뒤로</button>
          </div>
          <div className="right">
            <span>{owner.name}</span>
            <button className="fix-ask" type="button" aria-expanded={fixOpen} data-track="fix" onClick={() => setFixOpen((v) => !v)}>이 화면 고치고 싶어요</button>
          </div>
        </div>
        <div className={'fixbox' + (fixOpen ? ' open' : '')}>
          <b>이 화면을 고치고 싶으면 — 클로드 코드에게 말로 시킵니다.</b> 바오밥 직원들이 작업대의 「이 화면 불편해요」로 화면을 고쳐 가는 것과 같습니다.
          <pre>{owner.name}_작업대 폴더의 「{here?.cell.label ?? '이'}」 화면에서 [고치고 싶은 것]을 [이렇게] 바꿔 줘. 다른 화면은 건드리지 마.</pre>
        </div>
        <div className="content">
          <Outlet />
          <div className="foot">🔒 이 작업대는 내 컴퓨터에만 있습니다. 학원에 오지 않고, 강사도 보지 않습니다. · 자료 = src/data/workbench.ts · 칸 목록 = src/config/menu.ts · 모양은 바오밥 작업대를 본떴습니다 · [AI 생성 초안 - 검토 전]</div>
        </div>
      </div>
    </div>
  );
}
