import { MENU } from '../../lib/permissions.js';
import { INBOX_BOXES } from '../../lib/approval.js';

/**
 * 메뉴 설정 (경로는 역할과 상관없이 하나, 권한은 visible(ctx)로 판단)
 *
 * 화면 틀이 두 개입니다.
 *  - 업무 공간: 머리의 위 메뉴(WORKSPACE_MENUS) + 메뉴별 왼쪽 하위 메뉴(side)
 *  - 관리자 센터: 머리의 톱니 버튼으로 들어가는 별도 틀. 왼쪽 메뉴 묶음은 ADMIN_GROUPS
 *
 * ctx = { can(menu, action), scopeOf(menu), isChief, isTeamLeader, assistant, projects, recentQuestions }
 *
 * 화면이 아직 없는 기능은 목업 API로 동작하고, 메뉴만 있는 항목은 /soon(준비 중) 화면으로 갑니다.
 *
 * 항목 필드
 *  - to: 이동 경로 (쿼리 포함 가능)  - box: 결재함 상자 키 (선택 표시를 경로 + box 로 판단)
 *  - badge: 'approvals' 이면 결재 대기 건수 표시
 *  - visible(ctx): 보여 줄지 (없으면 항상)
 */

// 같은 /attendance/monthly 가 범위에 따라 한쪽 틀에만 들어갑니다 (ALL 이면 관리자 센터 '전사 근태').
const isAllScope = (ctx) => ctx.scopeOf(MENU.ATTENDANCE_MONTHLY) === 'ALL';

// 공휴일도 권한에 따라 한쪽에만 둡니다: 등록·수정·삭제 중 하나라도 있으면 관리자 센터, 보기(V)만 있으면 캘린더 왼쪽 메뉴.
const canManageHolidays = (ctx) => ['C', 'U', 'D'].some((action) => ctx.can(MENU.HOLIDAY, action));

// 아직 화면이 없는 메뉴는 '준비 중인 기능이에요' 화면(/soon)으로 보냅니다.
const soon = (name) => `/soon?name=${encodeURIComponent(name)}`;

// 관리자 센터에 들어갈 수 있는 사람(관리소장·인사 담당 등): 사원 등록, 역할, 연차 관리, 결재 양식 중 하나라도 있는 사람
const isAdminUser = (ctx) =>
  ctx.can(MENU.EMPLOYEE, 'C') || ctx.can(MENU.ROLE) || ctx.can(MENU.LEAVE_ADMIN) || ctx.can(MENU.APPROVAL_FORM);

const projectItems = (ctx) =>
  (ctx.projects || [])
    .filter((p) => p.status !== 'DONE')
    .map((p) => ({
      label: p.title,
      to: `/projects/${p.id}/board`,
      sub: p.key,
      match: (pathname) => pathname.startsWith(`/projects/${p.id}/`),
    }));

export const WORKSPACE_MENUS = [
  { key: 'home', label: '홈', paths: ['/home', '/dashboard'], side: null },
  {
    key: 'approvals',
    label: '전자결재',
    paths: ['/approvals'],
    side: {
      title: '전자결재',
      action: {
        label: '결재 올리기',
        to: '/approvals/new',
        visible: (ctx) => ctx.can(MENU.APPROVAL_DRAFT, 'C'),
      },
      groups: [
        {
          title: '결재함',
          visible: (ctx) => ctx.can(MENU.APPROVAL_INBOX),
          items: [
            { label: '결재할 문서', to: '/approvals', box: 'todo', badge: 'approvals' },
            { label: '진행 중', to: '/approvals?box=in-progress', box: 'in-progress' },
            { label: '완료', to: '/approvals?box=done', box: 'done' },
            { label: '참조 문서', to: '/approvals?box=reference', box: 'reference', badge: 'reference' },
          ],
        },
        {
          title: '내 문서',
          visible: (ctx) => ctx.can(MENU.APPROVAL_INBOX),
          items: [
            { label: '올린 문서', to: '/approvals?box=mine', box: 'mine' },
            { label: '임시 저장', to: '/approvals?box=drafts', box: 'drafts', badge: 'drafts' },
          ],
        },
        {
          title: '자주 쓰는 양식',
          visible: (ctx) => ctx.can(MENU.APPROVAL_DRAFT, 'C'),
          items: [
            { label: '연차·반차 신청', to: '/approvals/new?form=LEAVE', form: 'LEAVE' },
            { label: '연장 근무 신청', to: '/approvals/new?form=OVERTIME', form: 'OVERTIME' },
            { label: '일반 품의', to: '/approvals/new?form=GENERAL', form: 'GENERAL' },
          ],
        },
      ],
    },
  },
  {
    key: 'attendance',
    label: '근태·휴가',
    paths: ['/attendance', '/leaves'],
    side: {
      title: '근태·휴가',
      action: { label: '근태 신청', to: '/approvals/new', visible: (ctx) => ctx.can(MENU.APPROVAL_DRAFT, 'C') },
      help: 'attendance',
      groups: [
        {
          title: '근태 관리',
          items: [
            { label: '내 근태', to: '/attendance', visible: (ctx) => ctx.can(MENU.MY_ATTENDANCE) },
            {
              label: '우리 팀 근태',
              to: '/attendance/monthly',
              visible: (ctx) => ctx.can(MENU.ATTENDANCE_MONTHLY) && !isAllScope(ctx),
            },
            { label: '근무 시간·예상 수당', to: '/attendance/hours', visible: (ctx) => ctx.can(MENU.MY_ATTENDANCE) },
            {
              label: '출퇴근 정정',
              visible: (ctx) => ctx.can(MENU.APPROVAL_DRAFT, 'C'),
              to: '/approvals/new?form=ATTENDANCE_FIX',
              form: 'ATTENDANCE_FIX',
            },
            {
              label: '외근·출장',
              visible: (ctx) => ctx.can(MENU.APPROVAL_DRAFT, 'C'),
              to: '/approvals/new?form=FIELD_WORK',
              form: 'FIELD_WORK',
            },
          ],
        },
        {
          title: '휴가 관리',
          items: [
            { label: '내 연차', to: '/leaves', badge: 'leave' },
            {
              label: '휴가 신청',
              visible: (ctx) => ctx.can(MENU.APPROVAL_DRAFT, 'C'),
              to: '/approvals/new?form=LEAVE',
              form: 'LEAVE',
            },
            { label: '팀 휴가 일정', to: '/attendance/team-leave' },
          ],
        },
        {
          title: '신청 관리',
          items: [{ label: '신청 내역', to: '/attendance/requests', badge: 'requests' }],
        },
      ],
    },
  },
  {
    key: 'calendar',
    label: '캘린더',
    paths: ['/calendar', '/holidays'],
    side: {
      title: '캘린더',
      action: { label: '일정 등록', to: '/calendar?new=1' },
      groups: [
        {
          title: '내 캘린더',
          items: [
            { label: '내 일정', type: 'check', filter: 'mine', color: '#2456a0', to: '/calendar' },
            { label: '팀 일정', type: 'check', filter: 'team', color: '#8b95a1', to: '/calendar', badge: 'teamSize' },
            { label: '회사 일정·공휴일', type: 'check', filter: 'company', color: '#e03a3e', to: '/calendar' },
          ],
        },
        {
          visible: (ctx) => ctx.can(MENU.HOLIDAY) && !canManageHolidays(ctx),
          items: [{ label: '공휴일', to: '/holidays' }],
        },
      ],
    },
  },
  {
    key: 'projects',
    label: '프로젝트',
    paths: ['/projects'],
    entry: () => '/projects',
    visible: (ctx) => ctx.can(MENU.PROJECT),
    side: {
      title: '프로젝트',
      action: { label: '업무 추가', to: '/projects?newTask=1' },
      groups: [
        { title: '내가 속한 프로젝트', items: projectItems },
        {
          title: '전체',
          items: [
            { label: '모든 프로젝트', to: '/projects' },
            { label: '끝난 프로젝트', to: '/projects?ended=1', badge: 'endedProjects' },
          ],
        },
      ],
    },
  },
  {
    key: 'notices',
    label: '공지·게시판',
    paths: ['/notices', '/boards'],
    entry: () => '/notices',
    side: {
      title: '공지·게시판',
      action: { label: '글쓰기', to: '/notices/new' },
      groups: [
        { title: '공지', items: [{ label: '공지사항', to: '/notices', badge: 'notices' }] },
        {
          title: '게시판',
          items: (ctx) => [
            { label: '자유 게시판', to: '/boards/free' },
            { label: ctx.teamName ? `${ctx.teamName} 게시판` : '우리 팀 게시판', to: '/boards/team' },
          ],
        },
        {
          title: '내 글',
          items: [
            { label: '내가 쓴 글', to: '/notices/mine' },
            { label: '내 댓글', soon: true, to: soon('내 댓글') },
          ],
        },
      ],
    },
  },
  {
    key: 'edocs',
    label: '전자문서',
    paths: ['/edocs'],
    entry: (ctx) => (isAdminUser(ctx) ? '/edocs' : '/edocs/inbox'),
    side: {
      title: '전자문서',
      action: { label: '문서 보내기', to: '/edocs/send', visible: isAdminUser },
      groups: [
        {
          title: '받은 문서',
          items: [
            { label: '서명할 문서', to: '/edocs/inbox', badge: 'sign', noQuery: true },
            { label: '받은 문서 전체', to: '/edocs/inbox?all=1' },
          ],
        },
        {
          title: '인사팀',
          visible: isAdminUser,
          items: [
            { label: '보낸 문서', to: '/edocs' },
            { label: '문서 양식', to: '/edocs/templates', badge: 'docForms' },
            { label: '완료 문서 보관', to: '/edocs/archive' },
          ],
        },
      ],
    },
  },
  {
    // 서버에서 켜져 있고 시연 사용자가 아닐 때만 (메뉴 권한은 없고, 조회마다 서버가 검사)
    key: 'assistant',
    label: 'AI 비서',
    paths: ['/assistant'],
    entry: () => '/assistant',
    visible: (ctx) => ctx.assistant,
    side: {
      title: 'AI 비서',
      action: { label: '새 대화', to: '/assistant?new=1' },
      groups: [{ title: '최근 질문', items: (ctx) => ctx.recentQuestions || [] }],
    },
  },
];

export const ADMIN_GROUPS = [
  {
    title: '회사',
    visible: isAdminUser,
    items: [
      { label: '회사 정보', soon: true, to: '/company/info' },
      { label: '회사 설정', to: '/company/settings', noEntry: true },
    ],
  },
  {
    title: '조직·사람',
    items: [
      { label: '사원', to: '/org/employees', visible: (ctx) => ctx.can(MENU.EMPLOYEE) },
      { label: '부서', to: '/org/departments', visible: (ctx) => ctx.can(MENU.DEPARTMENT) },
      { label: '직급', soon: true, to: '/org/positions', visible: isAdminUser },
      { label: '역할·권한', to: '/org/roles', visible: (ctx) => ctx.can(MENU.ROLE) },
      { label: '공휴일', to: '/holidays', visible: canManageHolidays },
    ],
  },
  {
    title: '업무 규칙',
    items: [
      { label: '결재 양식', to: '/approval-forms', visible: (ctx) => ctx.can(MENU.APPROVAL_FORM) },
      { label: '근무 시간', to: '/work-rules/hours', noEntry: true, visible: isAdminUser },
    ],
  },
  {
    title: '근태·급여',
    items: [
      {
        label: '전사 근태',
        to: '/attendance/monthly',
        visible: (ctx) => ctx.can(MENU.ATTENDANCE_MONTHLY) && isAllScope(ctx),
      },
      { label: '연차 관리', to: '/leave/admin', visible: (ctx) => ctx.can(MENU.LEAVE_ADMIN) },
      { label: '월 마감', soon: true, to: '/attendance/close', visible: isAdminUser },
    ],
  },
  {
    title: 'AI',
    visible: isAdminUser,
    items: [{ label: '사용량·실행 기록', soon: true, to: '/ai-usage' }],
  },
];

/** 화면이 아직 없는(soon) 항목과 입구로 쓰지 않는(noEntry) 항목을 건너뛴 첫 항목의 경로 */
const firstReal = (groups) =>
  groups.flatMap((g) => g.items).find((item) => !item.soon && !item.noEntry && item.to)?.to ?? null;

const pathOf = (to) => to.split('?')[0];

/** pathname 이 base 이거나 그 아래(base/…)인지 */
const isUnder = (pathname, base) => pathname === base || pathname.startsWith(`${base}/`);

const shown = (node, ctx) => !node.visible || node.visible(ctx);

/** 권한에 맞는 항목만 남기고, 빈 묶음은 숨깁니다. */
function filterGroups(groups, ctx) {
  return groups
    .filter((group) => shown(group, ctx))
    .map((group) => ({
      ...group,
      items: (typeof group.items === 'function' ? group.items(ctx) : group.items).filter((item) => shown(item, ctx)),
    }))
    .filter((group) => group.items.length > 0);
}

/** 관리자 센터 왼쪽 메뉴 묶음 (보이는 것만). 비어 있으면 관리자 센터에 들어갈 수 없는 사람 */
export function getAdminGroups(ctx) {
  return filterGroups(ADMIN_GROUPS, ctx);
}

/** 관리자 센터 입구(톱니 버튼)가 가는 곳: 보이는 첫 메뉴 */
export function adminEntryPath(groups) {
  return firstReal(groups);
}

/**
 * 업무 공간 위 메뉴. 각 메뉴에 누르면 가는 곳(to)과 권한에 맞는 왼쪽 메뉴(side)를 채워 돌려줍니다.
 * 원래 항목이 있던 왼쪽 메뉴가 권한 때문에 전부 사라지면 그 위 메뉴는 숨깁니다.
 */
export function getWorkspaceMenus(ctx) {
  return WORKSPACE_MENUS.filter((menu) => shown(menu, ctx))
    .map((menu) => {
      if (!menu.side) return { ...menu, to: menu.paths[0] };
      const groups = filterGroups(menu.side.groups, ctx);
      const action = menu.side.action && shown(menu.side.action, ctx) ? menu.side.action : null;
      const hadContent = menu.side.groups.length > 0 || Boolean(menu.side.action);
      return {
        ...menu,
        side: { title: menu.side.title, action, groups, help: menu.side.help },
        to: menu.entry?.(ctx) ?? firstReal(groups) ?? action?.to ?? menu.paths[0],
        empty: hadContent && groups.length === 0 && !action,
      };
    })
    .filter((menu) => !menu.empty);
}

/** 현재 경로를 어느 틀로 그릴지: 관리자 센터 메뉴 항목에 해당하면 'admin', 아니면 'work' */
export function resolveArea(pathname, ctx) {
  const inAdmin = getAdminGroups(ctx).some((group) => group.items.some((item) => isUnder(pathname, pathOf(item.to))));
  return inAdmin ? 'admin' : 'work';
}

/** 현재 경로에 해당하는 업무 공간 위 메뉴 (없으면 undefined) */
export function findActiveMenu(menus, pathname) {
  return menus.find((menu) => menu.paths.some((base) => isUnder(pathname, base)));
}

/**
 * 왼쪽 메뉴 항목이 지금 선택된 항목인지.
 * 결재함은 경로(/approvals) + box 값으로 판단합니다. /approvals/123(문서 상세)은 어느 항목도 켜지 않습니다.
 */
export function isItemActive(item, pathname, search = '') {
  if (item.match) return item.match(pathname);
  if (item.type === 'check') return false;
  if (pathname !== pathOf(item.to)) return false;
  const params = new URLSearchParams(search);
  if (item.form !== undefined) return params.get('form') === item.form;
  if (item.box === undefined) {
    // /approvals/new 처럼 쿼리로 구분되는 항목이 같은 경로에 여럿 있으면 쿼리가 맞는 것만
    const q = item.to.split('?')[1];
    if (item.noQuery) return params.toString() === '';
    return q ? new URLSearchParams(q).toString() === params.toString() : true;
  }
  const param = params.get('box');
  const current = INBOX_BOXES.some((b) => b.key === param) ? param : 'todo';
  return item.box === current;
}
