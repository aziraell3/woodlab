import type { ReactNode } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { chairThumb } from '../features/chair/ChairThumb';
import { CHAIR_KIND } from '../features/chair/model';
import { WorkHistory } from '../features/sim/WorkHistory';
import { useWorks, type SimKind } from '../features/sim/works';
import { TABLE_KIND } from '../features/table/model';
import { tableThumb } from '../features/table/TableThumb';

/* 히스토리 — 시뮬레이터 화면들이 저장한 것을 한곳에서 봅니다. 불러오면 그 가구의 화면으로 넘어갑니다.
 * 새 가구(협탁 · AV장)를 만들면 아래에 한 줄을 더합니다. */
export default function SimHistoryPage() {
  return (
    <div>
      <PageHeader title="히스토리" sub="시뮬레이터에서 저장한 것이 모두 모입니다. 불러오면 그 화면으로 넘어가 이어서 쓸 수 있습니다." />
      <KindHistory kind={CHAIR_KIND} thumb={chairThumb} />
      <KindHistory kind={TABLE_KIND} thumb={tableThumb} />
    </div>
  );
}

function KindHistory<T>({ kind, thumb }: { kind: SimKind<T>; thumb: (data: T) => ReactNode }) {
  return <WorkHistory works={useWorks(kind)} thumb={thumb} />;
}
