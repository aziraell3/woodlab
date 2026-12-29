import { Fragment, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cellName, groups, isOpen, type Cell, type Group } from '../../config/menu';
import { workbench } from '../../data/workbench';
import { CellLink } from '../ui/CellLink';
import { useCurrentCell } from './useCurrentCell';

const ICON_DEFAULT = 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z';
const MAP_ICON = 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14';

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function CellItem({ cell, current, groupTitle }: { cell: Cell; current: string; groupTitle?: string }) {
  if (!isOpen(cell)) {
    return (
      <span title={cell.what}>
        <i>{cell.icon}</i>{cell.label}<small>{cell.status === 'planned' && !cell.part ? cell.session + '회차' : '준비 중'}</small>
      </span>
    );
  }
  return (
    <CellLink to={cell} className={cell.slug === current ? 'on' : ''}>
      <span style={{ all: 'unset' }}>{cell.icon}</span>{cell.label}
      {groupTitle && <small style={{ marginLeft: 'auto', color: '#8a8f96', fontSize: 12 }}>{groupTitle}</small>}
    </CellLink>
  );
}

/* 왼쪽 메뉴 — 영역 띠(숲빛)를 누르면 옆 칸에 그 영역의 화면 목록이 나옵니다(화면을 옮기지 않음) */
interface SidebarProps {
  /** 화면 목록을 접어 영역 띠만 남긴 상태 */
  folded: boolean;
  /** 접은 채 목록을 잠깐 띄운 상태 */
  peek: boolean;
  onPeek: (open: boolean) => void;
}

export function Sidebar({ folded, peek, onPeek }: SidebarProps) {
  const here = useCurrentCell();
  const current = here?.cell.slug ?? '';
  const homeGroup = here?.group ?? groups[0];
  const [picked, setPicked] = useState<Group>(homeGroup);
  const [query, setQuery] = useState('');
  const railRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setPicked(homeGroup);
    setQuery('');
  }, [homeGroup]);

  /* 띄운 목록이 닫히면 띠 표시를 지금 화면의 영역으로 되돌림 */
  useEffect(() => {
    if (folded && !peek) { setPicked(homeGroup); setQuery(''); }
  }, [folded, peek, homeGroup]);

  const pick = (g: Group) => {
    setPicked(g);
    if (folded) onPeek(!(peek && g === picked));
  };

  /* 모바일 영역 띠 가로 스크롤 — 더 있는 쪽을 흐리게, 마우스 휠도 가로로 */
  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const fade = () => {
      const max = rail.scrollWidth - rail.clientWidth;
      rail.classList.toggle('more-l', max > 1 && rail.scrollLeft > 1);
      rail.classList.toggle('more-r', max > 1 && rail.scrollLeft < max - 1);
    };
    const wheel = (e: WheelEvent) => {
      if (rail.scrollWidth <= rail.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      rail.scrollLeft += e.deltaY;
      e.preventDefault();
    };
    rail.addEventListener('scroll', fade, { passive: true });
    rail.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('resize', fade);
    fade();
    return () => {
      rail.removeEventListener('scroll', fade);
      rail.removeEventListener('wheel', wheel);
      window.removeEventListener('resize', fade);
    };
  }, []);

  /* 화면을 열면 지금 영역 단추가 가운데로 오게 */
  useEffect(() => {
    const rail = railRef.current;
    const on = rail?.querySelector<HTMLElement>('button.on');
    if (rail && on && rail.scrollWidth > rail.clientWidth) rail.scrollLeft = on.offsetLeft - (rail.clientWidth - on.offsetWidth) / 2;
  }, [homeGroup]);

  const q = query.trim();
  const hits = q ? groups.flatMap((g) => g.cells.filter((c) => (cellName(c) + ' ' + c.what).includes(q)).map((c) => ({ g, c }))) : [];
  const owner = workbench.owner;

  return (
    <aside className="sidebar">
      <nav className="rail" aria-label="영역" ref={railRef}>
        <Link className="mark" to="/" title={owner.workbenchName + ' 처음으로'}><img src="/favicon.svg" alt={owner.workbenchName} /></Link>
        {groups.filter((g) => g.key !== 'me').map((g) => (
          <button key={g.key} type="button" data-track={g.key} className={g === picked ? 'on' : ''} title={g.title} aria-expanded={folded ? peek && g === picked : undefined} onClick={() => pick(g)}>
            <Icon d={g.icon || ICON_DEFAULT} /><span>{g.short || g.title}</span>
          </button>
        ))}
        <span className="sp" />
        <CellLink to="map" className={'ri' + (current === 'map' ? ' on' : '')} title="작업대 지도 — 칸 전체">
          <Icon d={MAP_ICON} /><span>작업대 지도</span>
        </CellLink>
      </nav>
      <div className="panel">
        <Link className="brand" to="/"><b>{owner.workbenchName}</b><span>{owner.intro}</span></Link>
        <input type="search" placeholder="화면 찾기 (예: 시간, 날짜)" aria-label="화면 이름으로 찾기" value={query} onChange={(e) => setQuery(e.target.value)} />
        <h2>{q ? `「${q}」 찾기` : picked.title}</h2>
        <div className="cells">
          {q
            ? hits.length
              ? hits.map(({ g, c }) => <CellItem key={c.slug} cell={c} current={current} groupTitle={g.title} />)
              : <p className="hint">맞는 화면이 없습니다.</p>
            : picked.cells.map((c, i) => (
              <Fragment key={c.slug}>
                {c.part && c.part !== picked.cells[i - 1]?.part && <h3>{c.part}</h3>}
                <CellItem cell={c} current={current} />
              </Fragment>
            ))}
        </div>
        <p className="hint">🔒 칸은 AI 수업 회차마다 하나씩 열립니다. 칸을 늘리는 법은 「작업대 지도」 맨 아래에.</p>
      </div>
    </aside>
  );
}
