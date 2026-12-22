/**
 * 화면 틀(머리·왼쪽 메뉴)용 건수 모음 — GET /meta/shell
 * 기본 시나리오는 0, 디자인 시나리오(VITE_MOCK_SCENARIO=design)는 시안과 같은 숫자를 돌려줍니다.
 */
export function installShell({ route, scenario }) {
  const design = scenario === 'design';
  route('GET', '/meta/shell', () => ({
    messengerUnread: design ? 12 : 0,
    counts: design ? { notices: 1, sign: 2, docForms: 6, endedProjects: 4, requests: 3, teamSize: 6 } : {},
    help: design ? { attendance: { title: '근태 문의', text: '인사팀 김하은 · 내선 2140' } } : {},
  }));
}
