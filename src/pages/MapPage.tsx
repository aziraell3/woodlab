import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { cellName, FILL_LABEL, groups, isOpen, STATUS_LABEL, USAGE_LABEL } from '../config/menu';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { CellLink } from '../components/ui/CellLink';
import { Tag } from '../components/ui/Tag';

/* 작업대 지도 — menu.ts 를 그대로 보여 줍니다 */
export default function MapPage() {
  const { hash } = useLocation();

  /* 장면 주소 — /map#money 처럼 묶음 이름으로 */
  useEffect(() => {
    const m = /^#([a-z]+)$/.exec(hash);
    const el = m && document.getElementById('g-' + m[1]);
    if (!el) return;
    el.style.outline = '3px solid #C67B3C';
    el.style.outlineOffset = '2px';
    el.scrollIntoView({ block: 'start' });
    const t = setTimeout(() => { el.style.outline = ''; }, 2600);
    return () => clearTimeout(t);
  }, [hash]);

  return (
    <>
      <PageHeader title="작업대 지도" sub={<>내 작업대의 칸 전체입니다. 이 화면은 <code>src/config/menu.ts</code> 한 파일을 그대로 보여 줍니다 — 칸을 늘리면 여기 · 메뉴판 · 홈에 함께 나타납니다.</>} />

      {groups.map((g) => (
        <Card key={g.key} id={'g-' + g.key}>
          <h2>{g.title}</h2>
          <table>
            <tbody>
              <tr>
                <th style={{ width: '24%' }}>칸</th><th>무엇을 보나</th><th style={{ width: '11%' }}>상태</th>
                <th style={{ width: '10%' }}>쓰임</th><th style={{ width: '13%' }}>채움</th><th style={{ width: '9%' }}>회차</th>
              </tr>
              {g.cells.map((c) => (
                <tr key={c.slug}>
                  <td>{c.icon} {isOpen(c) ? <CellLink to={c}>{cellName(c)}</CellLink> : cellName(c)}</td>
                  <td>{c.what}</td>
                  <td><Tag tone={c.status}>{STATUS_LABEL[c.status]}</Tag></td>
                  <td><Tag tone={c.usage}>{USAGE_LABEL[c.usage]}</Tag></td>
                  <td><Tag tone={c.fill === 'auto' ? 'auto' : ''}>{FILL_LABEL[c.fill]}</Tag></td>
                  <td>{c.session}회</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ))}

      <div className="tip">
        <b>칸 하나 늘리는 법 (3단계)</b>
        <ol>
          <li><code>src/pages/</code> 에 화면 파일을 만든다 — 예) <code>WoodPage.tsx</code></li>
          <li><code>src/config/menu.ts</code> 의 알맞은 묶음에 한 줄을 더한다 — 예) <code>{"{ slug: 'wood', label: '목재 주문', icon: '🪵', path: '/wood', status: 'done', usage: 'live', fill: 'hand', session: 2, what: '…' }"}</code></li>
          <li><code>src/pages/registry.ts</code> 에 <code>wood</code> 와 화면 파일을 짝지어 적는다</li>
        </ol>
        클로드에게는 이렇게 말하면 됩니다 — <b>「「목재 주문」 칸을 만들고, menu.ts 와 registry.ts 에도 추가해 줘.」</b>
      </div>
      <div className="note"><b>놀이 규칙</b> — 쓰이는 칸은 남기고, 「안 씀」인 칸은 접습니다. 다 만들었는데 안 쓰는 칸이 생기기 때문에 「상태」와 「쓰임」을 따로 봅니다.</div>
    </>
  );
}
