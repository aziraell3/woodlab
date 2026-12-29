import { Strokes } from '../sim/Drawing';
import { Figure } from './Figure';
import { sizesOf, specs, type Table } from './model';
import '../../styles/make.css';

/* 히스토리의 작은 그림 — 테이블 앞모습과 내 스케치 */
export const tableThumb = (t: Table) => (
  <span className="pg-make">
    <Figure view="front" idea={t.idea} sizes={sizesOf(specs(t.idea), t.sizes)} build={t.build} person={false} ghost={t.sketch.front.length > 0} label="">
      <Strokes list={t.sketch.front} />
    </Figure>
  </span>
);
