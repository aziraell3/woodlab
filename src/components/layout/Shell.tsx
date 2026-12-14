import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { workbench } from '../../data/workbench';
import { Sidebar } from './Sidebar';
import { useCurrentCell } from './useCurrentCell';

/* 작업대 틀 — 왼쪽 메뉴 · 머리줄 · 「이 화면 고치고 싶어요」 · 바닥글. 화면 본문은 <Outlet /> 자리에 */
export function Shell() {
  const here = useCurrentCell();
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const [fixOpen, setFixOpen] = useState(false);
  const owner = workbench.owner;

  useEffect(() => {
    setFixOpen(false);
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="layout">
      <Sidebar />
      <div className="main">
        <div className="topbar">
          <button className="back" type="button" onClick={() => navigate(-1)}>‹ 뒤로</button>
          <div className="right">
            <span>{owner.name}</span>
            <button className="btn-fix" type="button" onClick={() => setFixOpen((v) => !v)}>이 화면 고치고 싶어요</button>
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
