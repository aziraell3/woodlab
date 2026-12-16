/* 스킬 현황 — 클로드 코드에서 부를 수 있는 스킬을 한곳에 적어 둔 사본
 *
 * 스킬은 이 저장소 밖(~/.claude/skills, 설치한 플러그인)에 있어서 화면이 직접 읽지 못합니다.
 * 스킬을 만들거나 플러그인을 넣고 빼면, 클로드에게 「스킬 현황 새로 고쳐 줘」라고 말해 이 파일을 고칩니다.
 */

export type SkillUse = 'live' | 'ready';

export interface MySkill {
  name: string;
  call: string[];
  kind: string;
  where: string;
  what: string;
  steps: string[];
  log?: { date: string; what: string }[];
}

export interface SkillSource {
  key: string;
  title: string;
  icon: string;
  what: string;
  color: string;
  skills: string[];
}

export const SNAPSHOT = '2026-12-16';

/* 내가 만든 것 — 실제로 쓰는 스킬 · 약속 */
export const mySkills: MySkill[] = [
  {
    name: '짠돌이',
    call: ['$짠돌', '짠돌이', '토큰 아껴', '대화가 길어졌어'],
    kind: '내 스킬',
    where: '~/.claude/skills/jjandol/SKILL.md',
    what: '토큰(사용량)을 아끼며 일하는 방법 — 켜면 그 뒤로 이 규칙대로 일한다',
    steps: ['화면 사진은 꼭 필요할 때만', '필요한 줄만 읽기', '일이 끝나면 이어갈 내용을 파일에', '답은 짧게', '쉬운 일은 가벼운 노력으로 해도 되는지 먼저 묻기'],
    log: [
      { date: '2026-12-16', what: '짠돌이 스킬과 성장일지를 만듦' },
      { date: '2026-12-16', what: '긴 작업 창 정리 — 이어갈 내용을 docs/이어갈내용.md에 적음' },
    ],
  },
  {
    name: '배포',
    call: ['$배포'],
    kind: '이 작업대의 약속',
    where: '.cursor/rules/deploy-command.mdc',
    what: '지금까지 바꾼 것을 커밋 · 푸시하고, 말하면 운영(main)까지 올린다',
    steps: ['바뀐 파일 확인', '비밀값 · .DS_Store 빼기', '빌드 통과 확인', 'cursor/ 브랜치에 커밋 · 푸시', '운영 배포 후 화면 확인'],
  },
];

/* 설치되어 부를 수 있는 스킬 — 묶음(플러그인)별 */
export const sources: SkillSource[] = [
  {
    key: 'builtin', title: '클로드 코드 기본', icon: '🧰', color: '#1F3B30',
    what: '코드 검토 · 배포 · 반복 실행 · 설정처럼 클로드 코드에 처음부터 들어 있는 것',
    skills: ['code-review', 'simplify', 'security-review', 'ship', 'steward', 'run', 'init', 'loop', 'schedule', 'update-config', 'keybindings-help', 'fewer-permission-prompts', 'claude-approvals', 'claude-api', 'plugin-authoring', 'dataviz'],
  },
  {
    key: 'anthropic', title: '앤트로픽 기본 스킬', icon: '📎', color: '#35705F',
    what: '문서(워드 · 엑셀 · 피피티 · PDF) · 브라우저 · 컴퓨터 사용 · 깊은 조사 · 메모리',
    skills: ['docx', 'xlsx', 'pptx', 'pdf', 'docs', 'google-workspace', 'deep-research', 'built-in-browser', 'chrome-browser', 'computer-use', 'consolidate-memory', 'import-memory', 'explain-usage', 'morning', 'skill-creator', 'mcp-builder', 'setup-claude', 'iphone-widget-builder', 'android-widget-builder'],
  },
  {
    key: 'pm', title: '제품 관리', icon: '🧭', color: '#8C4201',
    what: '아이디어 정리 · 기획서 · 로드맵 · 보고처럼 일을 계획하는 것',
    skills: ['brainstorm', 'product-brainstorming', 'write-spec', 'roadmap-update', 'sprint-planning', 'stakeholder-update', 'metrics-review', 'synthesize-research', 'competitive-brief'],
  },
  {
    key: 'marketing', title: '마케팅', icon: '📣', color: '#b3503a',
    what: '글 · 메일 · 캠페인 · 검색 노출(SEO) 점검',
    skills: ['content-creation', 'draft-content', 'email-sequence', 'campaign-plan', 'brand-review', 'seo-audit', 'performance-report', 'competitive-brief'],
  },
  {
    key: 'sales', title: '영업', icon: '🤝', color: '#6b7280',
    what: '손님 · 거래 관리(CRM) 중심 — 1인 공방에는 거의 쓰지 않는 묶음',
    skills: ['account-context', 'account-plan', 'account-research', 'account-tiering', 'call-prep', 'call-summary', 'close-plan', 'competitive-intelligence', 'create-an-asset', 'crm-hygiene-check', 'customer-health', 'customer-voice', 'daily-briefing', 'deal-advance-gap', 'deal-review', 'deal-signals', 'deal-slip-scenario', 'draft-outreach', 'end-of-day', 'expansion-whitespace', 'forecast', 'handle-objection', 'inbox-sweep', 'lead-triage', 'log-activity', 'pipeline-review', 'renewal-radar', 'rep-context', 'route-lead', 'schedule-meeting', 'setup', 'stakeholder-map', 'team-pipeline', 'update-opportunity', 'weekly-wrap', 'win-loss-review'],
  },
  {
    key: 'cowork', title: '플러그인 만들기', icon: '🧩', color: '#3f7a52',
    what: '플러그인을 새로 만들거나 내 일에 맞게 고치기',
    skills: ['create-cowork-plugin', 'cowork-plugin-customizer'],
  },
];
