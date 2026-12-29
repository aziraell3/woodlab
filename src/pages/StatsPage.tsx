import { Fragment, useCallback, useEffect, useState } from 'react';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { Stat } from '../components/ui/Stat';
import {
  bucketKeys, deviceName, duration, isExcluded, clickLabel, isLocalStats, keyOf, loadStats, pageName, setExcluded, sourceName, type Summary,
} from '../features/stats/stats';
import { MENUS } from '../features/stats/codes';
import '../styles/stats.css';

const RANGES = [{ days: 1, label: '오늘' }, { days: 7, label: '7일' }, { days: 30, label: '30일' }, { days: 90, label: '90일' }];
const num = (n: number) => n.toLocaleString('ko-KR');
const bucketName = (b: string) => (b.length === 2 ? Number(b) + '시' : `${Number(b.slice(5, 7))}/${Number(b.slice(8))}`);

/* 눈금 끝 — 딱 떨어지면서 두 칸으로 나눠지는 값 */
function niceMax(n: number): number {
  if (n <= 2) return 2;
  const p = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 3, 4, 6, 8, 10].map((k) => k * p).find((v) => v >= n && v % 2 === 0) ?? 10 * p;
}

function Trend({ data, days }: { data: Summary; days: number }) {
  const [at, setAt] = useState<number | null>(null);
  const found = new Map(data.buckets.map((b) => [b.bucket, b]));
  const rows = bucketKeys(days).map((bucket) => found.get(bucket) ?? { bucket, views: 0, clicks: 0, visitors: 0 });
  const top = niceMax(Math.max(...rows.map((r) => r.views)));
  const step = Math.ceil(rows.length / 8);
  const hover = at == null ? null : rows[at];

  return (
    <>
      <div className="trend" onPointerLeave={() => setAt(null)}>
        <div className="ys" aria-hidden="true"><span>{num(top)}</span><span>{num(top / 2)}</span><span>0</span></div>
        <div className="plot">
          {rows.map((r, i) => (
            <button key={r.bucket} type="button" data-track="bar" className={i === at ? 'on' : ''}
              aria-label={`${bucketName(r.bucket)} 진입 ${r.views} · 클릭 ${r.clicks} · 방문자 ${r.visitors}`}
              onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)}>
              <i style={{ height: (r.views / top) * 100 + '%' }} />
            </button>
          ))}
          {hover && at != null && (
            <div className="tt" style={at < rows.length / 2 ? { left: ((at + 1) / rows.length) * 100 + '%' } : { right: (1 - at / rows.length) * 100 + '%' }}>
              <span>{bucketName(hover.bucket)}</span>
              <b>{num(hover.views)}<small>진입</small></b>
              <span>클릭 {num(hover.clicks)} · 방문자 {num(hover.visitors)}</span>
            </div>
          )}
        </div>
        <div className="xs" aria-hidden="true">
          {rows.map((r, i) => <span key={r.bucket}>{i % step === 0 ? bucketName(r.bucket) : ''}</span>)}
        </div>
      </div>
      <details>
        <summary data-track="table">표로 보기</summary>
        <table>
          <tbody>
            <tr><th>{days <= 1 ? '시간' : '날짜'}</th><th className="n">진입</th><th className="n">클릭</th><th className="n">방문자</th></tr>
            {rows.map((r) => <tr key={r.bucket}><td>{bucketName(r.bucket)}</td><td className="n">{num(r.views)}</td><td className="n">{num(r.clicks)}</td><td className="n">{num(r.visitors)}</td></tr>)}
          </tbody>
        </table>
      </details>
    </>
  );
}

function Share({ rows }: { rows: { name: string; n: number }[] }) {
  const sum = rows.reduce((s, r) => s + r.n, 0);
  return (
    <table>
      <tbody>
        {rows.map((r) => <tr key={r.name}><td>{r.name}</td><td className="n">{num(r.n)}회</td><td className="n">{Math.round((r.n / sum) * 100)}%</td></tr>)}
      </tbody>
    </table>
  );
}

/* 메뉴별 — 메뉴판 순서 그대로, 아직 아무도 안 들어간 메뉴도 0 으로 보임. 방문자는 화면끼리 겹쳐 더할 수 없어 뺌 */
function Menus({ data }: { data: Summary }) {
  const [open, setOpen] = useState<string[]>([]);
  const sum = (codes: string[]) => {
    const rows = data.pages.filter((p) => p.page && codes.includes(p.page));
    const add = (k: 'views' | 'clicks' | 'ms') => rows.reduce((n, r) => n + r[k], 0);
    return { views: add('views'), clicks: add('clicks'), ms: add('ms') };
  };
  const rows = MENUS.map((m) => ({ ...m, ...sum(m.pages.map((p) => p.code)) }));
  const most = Math.max(1, ...rows.map((r) => r.views));
  const cells = (r: { views: number; clicks: number; ms: number }) => (
    <><td className="n">{num(r.views)}</td><td className="n">{num(r.clicks)}</td><td className="n">{r.views ? duration(r.ms / r.views) : '–'}</td></>
  );
  return (
    <div className="scroll">
      <table className="pages menus">
        <tbody>
          <tr><th>메뉴</th><th className="n">진입</th><th className="n">클릭</th><th className="n">머문 시간</th></tr>
          {rows.map((m) => {
            const on = open.includes(m.key);
            return (
              <Fragment key={m.key}>
                <tr className={m.views ? '' : 'zero'}>
                  <td>
                    <button type="button" aria-expanded={on} data-track="menu-open" onClick={() => setOpen(on ? open.filter((k) => k !== m.key) : [...open, m.key])}>
                      {m.title}<small>화면 {m.pages.length}개</small><code>{m.key}</code>{m.views > 0 && <i style={{ width: (m.views / most) * 100 + '%' }} />}
                    </button>
                  </td>
                  {cells(m)}
                </tr>
                {on && m.pages.map((p) => {
                  const r = sum([p.code]);
                  return (
                    <tr key={p.code} className={r.views ? 'sub' : 'sub zero'}>
                      <td>{p.name}<code>{p.code}</code></td>
                      {p.outside ? <td className="n" colSpan={3}>다른 사이트라 세지 않음</td> : cells(r)}
                    </tr>
                  );
                })}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* 통계보기 — track.js 가 모은 진입 · 클릭 · 머문 시간. 합계 · 비율은 화면이 계산 */
export default function StatsPage() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState<{ days: number; summary: Summary } | null>(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const [picked, setPicked] = useState('');
  const [excluded, setOff] = useState(isExcluded);

  useEffect(() => {
    let live = true;
    setError('');
    loadStats(days).then(
      (summary) => { if (live) setData({ days, summary }); },
      (e: unknown) => { if (live) { setData(null); setError(e instanceof Error ? e.message : String(e)); } },
    );
    return () => { live = false; };
  }, [days, tick]);

  const toggle = useCallback(() => { setExcluded(!excluded); setOff(!excluded); }, [excluded]);

  const S = data?.summary;
  const page = S?.pages.some((p) => keyOf(p) === picked) ? picked : '';
  const pickedRow = S?.pages.find((p) => keyOf(p) === page);
  const clicks = S ? (page ? S.clicks.filter((c) => keyOf(c) === page) : S.clicks).slice(0, 30) : [];
  const most = S ? Math.max(1, ...S.pages.map((p) => p.views)) : 1;

  return (
    <div className="pg-stats">
      <PageHeader title="통계보기" sub="어느 화면에 얼마나 들어오고, 거기서 무엇을 눌렀나 — 진입 · 클릭 · 머문 시간을 저절로 모읍니다." />

      <div className="sbar">
        <div className="seg" role="group" aria-label="기간">
          {RANGES.map((r) => <button key={r.days} type="button" aria-pressed={r.days === days} className={r.days === days ? 'on' : ''} data-track={'range-' + r.days} onClick={() => setDays(r.days)}>{r.label}</button>)}
        </div>
        <button type="button" className="plain" data-track="refresh" onClick={() => setTick((t) => t + 1)}>새로고침</button>
        <label className="off"><input type="checkbox" data-track="exclude" checked={excluded} onChange={toggle} />이 브라우저는 통계에서 빼기</label>
      </div>

      {isLocalStats() && <div className="note">내 컴퓨터(localhost)에서 연 화면이라 <b>이 브라우저에서 모은 기록만</b> 보입니다. 운영 통계와 섞이지 않습니다.</div>}
      {error && <div className="note">통계를 불러오지 못했습니다 — {error}</div>}
      {!S && !error && <div className="empty">불러오는 중…</div>}

      {S && data && (
        <div className={data.days === days ? '' : 'wait'}>
          <div className="grid stats">
            <Stat label="진입" value={num(S.totals.views)} unit="회" sub="화면을 연 횟수" tone="accent" />
            <Stat label="방문자" value={num(S.totals.visitors)} unit="명" sub={`브라우저 기준 · 방문 ${num(S.totals.sessions)}번`} />
            <Stat label="클릭" value={num(S.totals.clicks)} unit="회" sub={S.totals.views ? `진입 한 번에 ${(S.totals.clicks / S.totals.views).toFixed(1)}회` : '단추 · 링크 · 선택'} />
            <Stat label="평균 머문 시간" value={S.totals.views ? duration(S.totals.ms / S.totals.views) : '–'} sub="화면을 보고 있던 시간 ÷ 진입" />
          </div>

          {S.totals.views + S.totals.clicks === 0 ? <div className="empty">이 기간에 모인 기록이 없습니다.</div> : (
            <>
              <Card title={<>{data.days === 1 ? '시간별' : '날짜별'} 진입 <small>한국 시간</small></>}><Trend data={S} days={data.days} /></Card>

              <Card title={<>메뉴별 <small>누르면 그 아래 화면이 펼쳐집니다</small></>}><Menus data={S} /></Card>

              <div className="cols">
                <Card title={<>화면별 <small>누르면 그 화면의 클릭만 봅니다</small></>}>
                  <div className="scroll">
                    <table className="pages">
                      <tbody>
                        <tr><th>화면</th><th className="n">진입</th><th className="n">방문자</th><th className="n">클릭</th><th className="n">머문 시간</th></tr>
                        {S.pages.map((p) => (
                          <tr key={keyOf(p)} className={keyOf(p) === page ? 'on' : ''}>
                            <td>
                              <button type="button" aria-pressed={keyOf(p) === page} data-track="page" title={p.path} onClick={() => setPicked(keyOf(p) === page ? '' : keyOf(p))}>
                                {pageName(p)}<code>{p.page ?? p.path}</code><i style={{ width: (p.views / most) * 100 + '%' }} />
                              </button>
                            </td>
                            <td className="n">{num(p.views)}</td><td className="n">{num(p.visitors)}</td><td className="n">{num(p.clicks)}</td>
                            <td className="n">{p.views ? duration(p.ms / p.views) : '–'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>

                <Card title={<>많이 누른 것 <small>{pickedRow ? pageName(pickedRow) : '모든 화면'}</small></>}>
                  {page && <button type="button" className="plain all" data-track="page-all" onClick={() => setPicked('')}>모든 화면 보기</button>}
                  {clicks.length === 0 ? <div className="empty">클릭 기록이 없습니다.</div> : (
                    <div className="scroll">
                      <table>
                        <tbody>
                          <tr><th>누른 것</th><th>자리</th>{!page && <th>화면</th>}<th className="n">클릭</th></tr>
                          {clicks.map((c) => (
                            <tr key={[keyOf(c), c.area, c.code, c.label].join('|')}><td>{clickLabel(c)}<code>{c.code ?? '코드 없음'}</code></td><td>{c.area}</td>{!page && <td className="pg">{pageName(c)}</td>}<td className="n">{num(c.n)}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </Card>
              </div>

              <div className="cols even">
                <Card title={<>어디서 들어왔나 <small>처음 들어온 진입만</small></>}><Share rows={S.sources.map((r) => ({ ...r, name: sourceName(r.name) }))} /></Card>
                <Card title="어떤 화면 크기로 봤나"><Share rows={S.devices.map((r) => ({ ...r, name: deviceName(r.name) }))} /></Card>
              </div>
            </>
          )}
        </div>
      )}

      <div className="tip">
        <b>모으지 않는 것</b> — 입력한 글, 이름 · 연락처, 주소의 <code>?</code> <code>#</code> 뒤, 기기 지문. 코드가 있는 단추는 글자를 보내지 않고 코드만 셉니다. 코드가 없는 단추는 글자 속 숫자를 <code>#</code>로 바꾸고, 돈 · 손님 · 메일 · 일정 화면에서는 「가린 단추」로만 셉니다. 코드표는 <code>src/features/stats/codes.ts</code>에 있습니다.
      </div>
    </div>
  );
}
