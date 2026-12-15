import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { findCell, type Cell } from '../../config/menu';

interface Props {
  to: string | Cell;
  hash?: string;
  className?: string;
  title?: string;
  children: ReactNode;
}

/* 칸으로 가는 링크 — 새 창 칸은 새 창, 작업대 화면은 라우터 링크, 외부 주소는 일반 링크 */
export function CellLink({ to, hash, className, title, children }: Props) {
  const cell = typeof to === 'string' ? findCell(to)?.cell : to;
  const suffix = hash ? '#' + hash : '';
  if (cell?.window) return <a className={className} title={title} href={cell.window + suffix} target="_blank" rel="noopener">{children}</a>;
  if (cell?.path) return <Link className={className} title={title} to={cell.path + suffix}>{children}</Link>;
  if (cell?.href) return <a className={className} title={title} href={cell.href + suffix}>{children}</a>;
  return <span className={className} title={title}>{children}</span>;
}
