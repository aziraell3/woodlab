import type { CSSProperties, ReactNode } from 'react';
import { CellLink } from './CellLink';

interface Props {
  title?: ReactNode;
  more?: { to: string; label: string; hash?: string };
  count?: number;
  id?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/* 카드 (작업대 Card) */
export function Card({ title, more, count, id, className, style, children }: Props) {
  return (
    <section className={'card' + (className ? ' ' + className : '')} id={id} style={style}>
      {(title || more) && (
        <div className="ch">
          {title && <h2>{title}{count != null && <small>{count}건</small>}</h2>}
          {more && <CellLink className="more" to={more.to} hash={more.hash}>{more.label} ›</CellLink>}
        </div>
      )}
      {children}
    </section>
  );
}
