import api, { unwrap } from './axios';

/**
 * 조직도 — 회사 설정의 부서 정보를 그림·목록으로 보여 줍니다. (백엔드에 아직 없음 — 목업 서버가 같은 주소·모양으로 답함)
 * 실제 서버에 없으면 404 → 화면은 "준비 중인 기능이에요" 한 줄.
 */
export const orgChartApi = {
  /**
   * GET /org-chart
   * → { company:{ name, count }, ceo:{ id, name, title, present, email, hireDate },
   *     divisions:[{ id, name, count, head:{ name }|null, tone:'blue'|'teal'|'green',
   *       teams:[{ id, name, count, head:{ name, title }|null, mine:boolean,
   *         members:[{ id, name, position, contract, me, present, avatarUrl?, email, hireDate }] }] }] }
   */
  chart: () => unwrap(api.get('/org-chart')),
  /**
   * GET /org-chart/members/:id
   * → { id, name, position, contract, me, department, division, present, email, hireDate:'YYYY-MM-DD', projects:[string], avatarUrl? }
   */
  member: (id) => unwrap(api.get(`/org-chart/members/${id}`)),
};
