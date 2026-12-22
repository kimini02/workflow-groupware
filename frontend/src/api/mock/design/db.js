// V2-UI-02 디자인 시나리오 데이터 (실제 회사·사람이 아닙니다): 주식회사 플로우랩, 52명.
// 로그인 계정(비밀번호 Mock1234!): 강태오(사원 화면) · 박준서(팀장·결재자 화면) · 김하은(인사·관리자 센터 화면)
import { menus, MOCK_PASSWORD } from '../db';
import avatar from '@/assets/design/taeo-avatar.jpg';

export const DESIGN_TODAY = '2026-12-07';
export const DESIGN_NOW = `${DESIGN_TODAY}T09:00:00`;
export const DESIGN_DOMAIN = 'flowlab.kr';

const p = (actions, scope = null) => ({
  view: actions.includes('V'),
  create: actions.includes('C'),
  update: actions.includes('U'),
  delete: actions.includes('D'),
  scope,
});

// 이름 → 영문 아이디(이메일 앞부분). 시안에 보이는 사람만 직접 적고 나머지는 만들어 씁니다.
const EN = {
  박준서: 'junseo.park',
  최희운: 'heeun.choi',
  정민우: 'minwoo.jung',
  강태오: 'taeo.kang',
  윤서아: 'seoa.yoon',
  한도겸: 'dogyeom.han',
  오지훈: 'jihoon.oh',
  김하은: 'haeun.kim',
  조은비: 'eunbi.cho',
};

export function createDesignDb() {
  const roles = [
    {
      id: 1,
      code: 'CHIEF',
      name: '관리소장',
      description: '회사 전체를 관리합니다. 최초 설치 때 만들어지는 계정이 가집니다.',
      system: true,
      locked: true,
    },
    {
      id: 2,
      code: 'LEADER',
      name: '팀장',
      description: '부서원의 결재를 처리하고 소속 부서의 근태와 연차를 봅니다.',
      system: true,
      locked: false,
    },
    {
      id: 3,
      code: 'EMPLOYEE',
      name: '사원',
      description: '모든 사원이 기본으로 가집니다. 본인 데이터만 봅니다.',
      system: true,
      locked: false,
    },
    {
      id: 4,
      code: 'CUSTOM_4',
      name: '인사 담당',
      description: '사원 등록과 연차 조정을 맡습니다. 휴가 결재에 자동으로 참조됩니다.',
      system: false,
      locked: false,
    },
    {
      id: 5,
      code: 'CUSTOM_5',
      name: '근태 담당',
      description: '월간 근태표를 관리하고 공휴일을 등록합니다.',
      system: false,
      locked: false,
    },
    {
      id: 6,
      code: 'CUSTOM_6',
      name: '재무 승인',
      description: "일반 품의 결재선의 '재무 승인' 단계에 자동으로 들어갑니다.",
      system: false,
      locked: false,
    },
  ];

  const allMenus = Object.fromEntries(
    menus.map((m) => [m.code, p(m.allowedActions, m.scopeApplicable ? 'ALL' : null)]),
  );
  const rolePermissions = {
    CHIEF: allMenus,
    LEADER: {
      APPROVAL_INBOX: p(['V']),
      APPROVAL_DRAFT: p(['C']),
      MY_ATTENDANCE: p(['V', 'C']),
      ATTENDANCE_MONTHLY: p(['V'], 'DEPT_TREE'),
      LEAVE_ADMIN: p(['V'], 'DEPT_TREE'),
      DEPARTMENT: p(['V']),
      EMPLOYEE: p(['V'], 'DEPT_TREE'),
      PROJECT: p(['V', 'C', 'U'], 'DEPT'),
      HOLIDAY: p(['V']),
    },
    EMPLOYEE: {
      APPROVAL_INBOX: p(['V']),
      APPROVAL_DRAFT: p(['C']),
      MY_ATTENDANCE: p(['V', 'C']),
      PROJECT: p(['V'], 'SELF'),
      HOLIDAY: p(['V']),
    },
    CUSTOM_4: {
      APPROVAL_INBOX: p(['V']),
      APPROVAL_DRAFT: p(['C']),
      MY_ATTENDANCE: p(['V', 'C']),
      LEAVE_ADMIN: p(['V', 'C', 'U'], 'ALL'),
      DEPARTMENT: p(['V']),
      EMPLOYEE: p(['V', 'C', 'U'], 'ALL'),
      ATTENDANCE_MONTHLY: p(['V', 'U'], 'ALL'),
      APPROVAL_FORM: p(['V', 'U']),
      ROLE: p(['V']),
      PROJECT: p(['V'], 'DEPT'),
      HOLIDAY: p(['V']),
    },
    CUSTOM_5: { ATTENDANCE_MONTHLY: p(['V', 'U'], 'ALL'), HOLIDAY: p(['V', 'C', 'U', 'D']) },
    CUSTOM_6: { APPROVAL_INBOX: p(['V']) },
  };

  // 부서: headName 은 아래 사람 목록의 이름으로 찾습니다.
  const deptDefs = [
    [1, '주식회사 플로우랩', null, '한지원'],
    [2, '개발본부', 1, '권태민'],
    [3, '플랫폼개발팀', 2, '박준서'],
    [4, '디자인팀', 2, '송유나'],
    [5, '사업본부', 1, '문수진'],
    [6, '영업팀', 5, '배정호'],
    [7, '마케팅팀', 5, '노하린'],
    [8, '고객지원팀', 5, '임재현'],
    [9, '경영지원본부', 1, '장도윤'],
    [10, '경영지원팀', 9, '서민재'],
    [11, '인사팀', 9, '조은비'],
  ];
  const deptId = Object.fromEntries(deptDefs.map(([id, name]) => [name, id]));

  const positions = [
    { id: 1, name: '사원', rankOrder: 1 },
    { id: 2, name: '대리', rankOrder: 2 },
    { id: 3, name: '선임', rankOrder: 3 },
    { id: 4, name: '팀장', rankOrder: 4 },
    { id: 5, name: '본부장', rankOrder: 5 },
    { id: 6, name: '대표이사', rankOrder: 6 },
  ];
  const POS = { 사원: 1, 대리: 2, 선임: 3, 팀장: 4, 본부장: 5, 대표이사: 6 };

  // [이름, 부서, 직급, 역할, 입사일, 추가값]. 52명: 대표 1 + 팀 합계 51 (본부장 3명은 자기 팀 소속)
  const L = ['LEADER'];
  const E = ['EMPLOYEE'];
  const people = [
    ['한지원', '주식회사 플로우랩', '대표이사', ['CHIEF'], '2018-01-02'],
    // 플랫폼개발팀 7
    ['박준서', '플랫폼개발팀', '팀장', L, '2020-02-03'],
    ['최희운', '플랫폼개발팀', '선임', E, '2021-03-02'],
    ['정민우', '플랫폼개발팀', '선임', E, '2021-05-10'],
    ['강태오', '플랫폼개발팀', '사원', E, '2024-03-04', { avatarUrl: avatar }],
    ['윤서아', '플랫폼개발팀', '사원', E, '2024-09-02'],
    ['한도겸', '플랫폼개발팀', '사원', E, '2025-01-06'],
    ['오지훈', '플랫폼개발팀', '사원', E, '2025-06-02', { contract: true }],
    // 디자인팀 6 (권태민 본부장 포함)
    ['송유나', '디자인팀', '팀장', L, '2020-04-06'],
    ['권태민', '디자인팀', '본부장', L, '2019-02-11'],
    ['이채원', '디자인팀', '선임', E, '2022-01-03'],
    ['김도현', '디자인팀', '대리', E, '2023-02-13'],
    ['정수민', '디자인팀', '사원', E, '2024-04-01'],
    ['류하준', '디자인팀', '사원', E, '2025-02-03'],
    // 영업팀 12 (문수진 본부장 포함)
    ['배정호', '영업팀', '팀장', L, '2019-06-03'],
    ['문수진', '영업팀', '본부장', L, '2018-03-05'],
    ['안재현', '영업팀', '선임', E, '2020-09-07'],
    ['홍지수', '영업팀', '선임', E, '2021-02-01'],
    ['차민호', '영업팀', '대리', E, '2022-05-02'],
    ['서예린', '영업팀', '대리', E, '2022-08-16'],
    ['도윤재', '영업팀', '사원', E, '2023-03-06'],
    ['변소연', '영업팀', '사원', E, '2023-07-03'],
    ['곽지후', '영업팀', '사원', E, '2024-01-08'],
    ['남가은', '영업팀', '사원', E, '2024-06-03'],
    ['성현우', '영업팀', '사원', E, '2025-03-04'],
    ['탁은서', '영업팀', '사원', E, '2025-09-01'],
    // 마케팅팀 8
    ['노하린', '마케팅팀', '팀장', L, '2020-01-06'],
    ['유시우', '마케팅팀', '선임', E, '2021-04-05'],
    ['마지안', '마케팅팀', '대리', E, '2022-02-07'],
    ['표서진', '마케팅팀', '대리', E, '2022-11-01'],
    ['감도하', '마케팅팀', '사원', E, '2023-05-02'],
    ['예나윤', '마케팅팀', '사원', E, '2024-02-05'],
    ['빈지원', '마케팅팀', '사원', E, '2024-10-07'],
    ['석하율', '마케팅팀', '사원', E, '2025-05-12'],
    // 고객지원팀 5
    ['임재현', '고객지원팀', '팀장', L, '2019-10-14'],
    ['구서현', '고객지원팀', '대리', E, '2022-03-07'],
    ['명하늘', '고객지원팀', '사원', E, '2023-09-04'],
    ['피수아', '고객지원팀', '사원', E, '2024-08-05'],
    ['라이안', '고객지원팀', '사원', E, '2025-04-07'],
    // 경영지원팀 9 (장도윤 본부장 포함)
    ['서민재', '경영지원팀', '팀장', L, '2019-03-04'],
    ['장도윤', '경영지원팀', '본부장', L, '2018-05-14'],
    ['추민아', '경영지원팀', '선임', E, '2020-11-02'],
    ['공태리', '경영지원팀', '대리', E, '2021-10-04'],
    ['소이든', '경영지원팀', '대리', E, '2022-06-13'],
    ['방지호', '경영지원팀', '사원', E, '2023-04-03'],
    ['엄수빈', '경영지원팀', '사원', E, '2024-05-07'],
    ['육채은', '경영지원팀', '사원', E, '2024-12-02'],
    ['제갈윤', '경영지원팀', '사원', E, '2025-07-07'],
    // 인사팀 4
    ['조은비', '인사팀', '팀장', L, '2020-08-03'],
    ['김하은', '인사팀', '대리', ['EMPLOYEE', 'CUSTOM_4'], '2022-01-03'],
    ['위서율', '인사팀', '사원', ['EMPLOYEE', 'CUSTOM_4'], '2024-03-04'],
    ['천나연', '인사팀', '사원', ['EMPLOYEE', 'CUSTOM_5'], '2025-08-04'],
  ];

  const users = people.map(([name, dept, pos, roleList, hire, extra = {}], i) => {
    const id = i + 1;
    const en = EN[name] || `member${String(id).padStart(2, '0')}`;
    return {
      id,
      loginId: String(2018000 + id),
      name,
      email: `${en}@${DESIGN_DOMAIN}`,
      departmentId: deptId[dept],
      positionId: POS[pos],
      roles: [...roleList],
      hireDate: hire,
      status: 'ACTIVE',
      invitationPending: false,
      mustChangePw: false,
      tokenVersion: 0,
      password: MOCK_PASSWORD,
      ...extra,
    };
  });
  const userId = Object.fromEntries(users.map((u) => [u.name, u.id]));
  const departments = deptDefs.map(([id, name, parentId, head], i) => ({
    id,
    name,
    code: `D-${String(id).padStart(4, '0')}`,
    parentId,
    headUserId: userId[head],
    sortOrder: i + 1,
    schedule: null,
  }));

  const holidays = [
    ['2026-01-01', '신정'],
    ['2026-02-17', '설날'],
    ['2026-05-05', '어린이날'],
    ['2026-09-25', '추석'],
    ['2026-10-09', '한글날'],
    ['2026-12-25', '성탄절'],
    ['2027-01-01', '신정'],
  ].map(([date, name], i) => ({ id: i + 1, date, name, substitute: false }));

  return {
    roles,
    rolePermissions,
    departments,
    positions,
    users,
    holidays,
    defaultSchedule: { startTime: '10:00', endTime: '19:00', lateGraceMin: 10 },
    setupTokens: {},
    seq: { role: 7, department: 12, user: users.length + 1, holiday: 100 },
    mailEnabled: true,
    design: true,
    // 결재 문서 '판단 도움' (시안): 휴가 기간 팀 일정, 연장 근무 주간 시간
    teamNotes: { '2026-12-17': '팀 회의 없음', '2026-12-18': 'WF-17 마감 (최희운·강태오)' },
    handoverNotes: { [userId['최희운']]: 'WF-17 함께 담당' },
    weekRange: '11/30–12/6',
    weekWorkedMinutes: 41 * 60 + 20,
    dayNotes: { '2026-12-24': '오후 반일 근무' },
    // 오늘(12/7) 출근 전인 사람: 강태오·한도겸 (시안)
    notClockedIn: [userId['강태오'], userId['한도겸']],
    byName: userId,
    company: { name: '주식회사 플로우랩', ceo: '한지원', code: 'flowlab' },
  };
}
