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

/* 칸으로 가는 링크 — 옮긴 칸은 라우터 링크, 옛 화면 · 외부 주소는 일반 링크 */
export function CellLink({ to, hash, className, title, children }: Props) {
  const cell = typeof to === 'string' ? findCell(to)?.cell : to;
  const suffix = hash ? '#' + hash : '';
  if (cell?.path) return <Link className={className} title={title} to={cell.path + suffix}>{children}</Link>;
  if (cell?.href) return <a className={className} title={title} href={cell.href + suffix}>{children}</a>;
  return <span className={className} title={title}>{children}</span>;
}
