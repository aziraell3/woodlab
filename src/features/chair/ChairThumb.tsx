import { Strokes } from '../sim/Drawing';
import { Figure } from './Figure';
import { bodyOf, sizesOf, specs, type Chair } from './model';
import '../../styles/make.css';

/* 히스토리의 작은 그림 — 의자와 내 스케치 */
export const chairThumb = (c: Chair) => (
  <span className="pg-make">
    <Figure view="side" body={bodyOf(c.idea)} sizes={sizesOf(specs(c.idea), c.sizes)} build={c.build} ghost={c.sketch.side.length > 0} label="">
      <Strokes list={c.sketch.side} />
    </Figure>
  </span>
);
