import { useEffect, type ReactNode } from 'react';
import { workbench } from '../../data/workbench';
import { useCurrentCell } from './useCurrentCell';

/* 화면 제목줄 (작업대 PageHeader) — 「영역 › 화면」 위치 · 제목 · 설명 */
export function PageHeader({ title, sub }: { title: string; sub?: ReactNode }) {
  const here = useCurrentCell();

  useEffect(() => {
    document.title = title + ' — ' + workbench.owner.workbenchName;
  }, [title]);

  return (
    <div className="ph">
      <div>
        {here && <div className="crumb"><b>{here.group.title}</b> › {here.cell.label}</div>}
        <h1>{title}</h1>
        {sub && <p>{sub}</p>}
      </div>
    </div>
  );
}
