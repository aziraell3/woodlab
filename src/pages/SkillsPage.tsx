import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { Tag } from '../components/ui/Tag';
import { mySkills, SNAPSHOT, sources } from '../data/skills';
import '../styles/skills.css';

/* 스킬 현황 — 내가 만든 스킬 · 약속과, 설치되어 부를 수 있는 스킬을 한눈에 */
export default function SkillsPage() {
  const installed = sources.reduce((s, g) => s + g.skills.length, 0);
  const total = installed + mySkills.length;
  const max = Math.max(...sources.map((g) => g.skills.length));
  const logs = mySkills.reduce((s, m) => s + (m.log?.length || 0), 0);

  return (
    <div className="pg-skills">
      <PageHeader title="스킬 현황" sub={<>클로드 코드에서 부를 수 있는 스킬입니다. 내가 만들어 쓰는 것은 위에, 설치만 되어 있는 것은 아래에 모았습니다. <span className="snap">{SNAPSHOT} 기준</span></>} />

      <div className="grid stats">
        <div className="stat"><span className="l">부를 수 있는 스킬</span><span className="v">{total}<small>개</small></span><span className="s">묶음 {sources.length + 1}개</span></div>
        <div className="stat"><span className="l">내가 만들어 쓰는 것</span><span className="v accent">{mySkills.length}<small>개</small></span><span className="s">{mySkills.map((m) => m.call[0]).join(' · ')}</span></div>
        <div className="stat"><span className="l">설치만 된 것</span><span className="v">{installed}<small>개</small></span><span className="s">필요할 때 이름으로 부르기</span></div>
        <div className="stat"><span className="l">성장일지</span><span className="v">{logs}<small>줄</small></span><span className="s">일을 마칠 때마다 한 줄</span></div>
      </div>

      <Card title="⭐ 내가 만들어 쓰는 것">
        <div className="mine">
          {mySkills.map((m) => (
            <article key={m.name} className="mine-card">
              <div className="mine-head">
                <strong>{m.name}</strong>
                <Tag tone="live">씀</Tag>
                <span className="kind">{m.kind}</span>
              </div>
              <p className="mine-what">{m.what}</p>
              <div className="calls">{m.call.map((c) => <code key={c}>{c}</code>)}</div>
              <ol className="steps">{m.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
              {m.log && (
                <ul className="log">{m.log.map((l, i) => <li key={i}><b>{l.date}</b> {l.what}</li>)}</ul>
              )}
              <div className="where">{m.where}</div>
            </article>
          ))}
        </div>
      </Card>

      <Card title={<>어디서 온 스킬인가 <small>묶음마다 스킬 수</small></>}>
        <div className="bars">
          <div className="bar-row mine-row">
            <span className="bar-label">⭐ 내가 만든 것</span>
            <span className="bar-track"><span className="bar" style={{ width: `${(mySkills.length / max) * 100}%`, background: 'var(--copper)' }} /></span>
            <span className="bar-n">{mySkills.length}</span>
          </div>
          {sources.map((g) => (
            <a key={g.key} className="bar-row" data-track="group" href={'#s-' + g.key}>
              <span className="bar-label">{g.icon} {g.title}</span>
              <span className="bar-track"><span className="bar" style={{ width: `${(g.skills.length / max) * 100}%`, background: g.color }} /></span>
              <span className="bar-n">{g.skills.length}</span>
            </a>
          ))}
        </div>
      </Card>

      <div className="sources">
        {sources.map((g) => (
          <Card key={g.key} id={'s-' + g.key} title={<>{g.icon} {g.title}<small>{g.skills.length}개</small></>} className="source" style={{ borderTop: `4px solid ${g.color}` }}>
            <p className="source-what">{g.what}</p>
            <div className="chips">{g.skills.map((s) => <span key={s}>{s}</span>)}</div>
          </Card>
        ))}
      </div>

      <Card title="스킬을 늘리거나 고칠 때">
        <ul className="how">
          <li>새 스킬은 클로드에게 「○○ 하는 스킬 만들어 줘」라고 말하면 <code>~/.claude/skills/</code>에 생깁니다.</li>
          <li>설치된 스킬은 이름을 말하거나 <code>/이름</code>으로 부릅니다. 대화 내용이 맞으면 클로드가 알아서 꺼내 쓰기도 합니다.</li>
          <li>이 화면은 <code>src/data/skills.ts</code>를 그대로 보여 줍니다. 스킬이 바뀌면 「스킬 현황 새로 고쳐 줘」라고 말하십시오.</li>
        </ul>
      </Card>
    </div>
  );
}
