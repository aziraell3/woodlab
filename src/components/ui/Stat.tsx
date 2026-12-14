import type { ReactNode } from 'react';
import { CellLink } from './CellLink';

interface Props {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  sub?: ReactNode;
  tone?: 'accent' | 'warn' | '';
  to?: string;
}

/* 숫자 카드 (작업대 StatCard) */
export function Stat({ label, value, unit, sub, tone, to }: Props) {
  const body = (
    <>
      <span className="l">{label}</span>
      <span className={'v' + (tone ? ' ' + tone : '')}>{value}{unit && <small>{unit}</small>}</span>
      {sub && <span className="s">{sub}</span>}
    </>
  );
  return to ? <CellLink className="stat" to={to}>{body}</CellLink> : <div className="stat">{body}</div>;
}
