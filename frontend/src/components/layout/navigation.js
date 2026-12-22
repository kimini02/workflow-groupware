import { MENU } from '../../lib/permissions.js';
import { INBOX_BOXES } from '../../lib/approval.js';

/**
 * 메뉴 설정 (경로는 역할과 상관없이 하나, 권한은 visible(ctx)로 판단)
 *
 * 화면 틀이 두 개입니다.
 *  - 업무 공간: 머리의 위 메뉴(WORKSPACE_MENUS) + 메뉴별 왼쪽 하위 메뉴(side)
 *  - 관리자 센터: 머리의 톱니 버튼으로 들어가는 별도 틀. 왼쪽 메뉴 묶음은 ADMIN_GROUPS
 *
 * ctx = { can(menu, action), scopeOf(menu), isChief, isTeamLeader, assistant }
 *
 * 향후(앱에 화면이 생기면 추가): 공지·게시판, 전자문서.
 * 누르면 갈 곳이 없는 메뉴는 만들지 않습니다.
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
            { label: '참조 문서', to: '/approvals?box=reference', box: 'reference' },
          ],
        },
        {
          title: '내 문서',
          visible: (ctx) => ctx.can(MENU.APPROVAL_INBOX),
          items: [
            { label: '올린 문서', to: '/approvals?box=mine', box: 'mine' },
            { label: '임시 저장', to: '/approvals?box=drafts', box: 'drafts' },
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
      groups: [
        {
          title: '근태',
          items: [
            { label: '내 근태', to: '/attendance', visible: (ctx) => ctx.can(MENU.MY_ATTENDANCE) },
            {
              label: '우리 팀 근태',
              to: '/attendance/monthly',
              visible: (ctx) => ctx.can(MENU.ATTENDANCE_MONTHLY) && !isAllScope(ctx),
            },
          ],
        },
        { title: '휴가', items: [{ label: '내 연차', to: '/leaves' }] },
      ],
    },
  },
  {
    key: 'calendar',
    label: '캘린더',
    paths: ['/calendar', '/holidays'],
    side: {
      title: '캘린더',
      groups: [
        {
          items: [
            { label: '캘린더', to: '/calendar' },
            {
              label: '공휴일',
              to: '/holidays',
              visible: (ctx) => ctx.can(MENU.HOLIDAY) && !canManageHolidays(ctx),
            },
          ],
        },
      ],
    },
  },
  {
    key: 'projects',
    label: '프로젝트',
    paths: ['/projects'],
    visible: (ctx) => ctx.can(MENU.PROJECT),
    side: { title: '프로젝트', groups: [] },
  },
  {
    // 서버에서 켜져 있고 시연 사용자가 아닐 때만 (메뉴 권한은 없고, 조회마다 서버가 검사). 홈처럼 본문 전체 폭
    key: 'assistant',
    label: 'AI 비서',
    paths: ['/assistant'],
    visible: (ctx) => ctx.assistant,
    side: null,
  },
];

export const ADMIN_GROUPS = [
  {
    title: '조직·사람',
    items: [
      { label: '사원', to: '/org/employees', visible: (ctx) => ctx.can(MENU.EMPLOYEE) },
      { label: '부서', to: '/org/departments', visible: (ctx) => ctx.can(MENU.DEPARTMENT) },
      { label: '역할·권한', to: '/org/roles', visible: (ctx) => ctx.can(MENU.ROLE) },
      { label: '공휴일', to: '/holidays', visible: canManageHolidays },
    ],
  },
  {
    title: '업무 규칙',
    items: [{ label: '결재 양식', to: '/approval-forms', visible: (ctx) => ctx.can(MENU.APPROVAL_FORM) }],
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
    ],
  },
];

const pathOf = (to) => to.split('?')[0];

/** pathname 이 base 이거나 그 아래(base/…)인지 */
const isUnder = (pathname, base) => pathname === base || pathname.startsWith(`${base}/`);

const shown = (node, ctx) => !node.visible || node.visible(ctx);

/** 권한에 맞는 항목만 남기고, 빈 묶음은 숨깁니다. */
function filterGroups(groups, ctx) {
  return groups
    .filter((group) => shown(group, ctx))
    .map((group) => ({ ...group, items: group.items.filter((item) => shown(item, ctx)) }))
    .filter((group) => group.items.length > 0);
}

/** 관리자 센터 왼쪽 메뉴 묶음 (보이는 것만). 비어 있으면 관리자 센터에 들어갈 수 없는 사람 */
export function getAdminGroups(ctx) {
  return filterGroups(ADMIN_GROUPS, ctx);
}

/** 관리자 센터 입구(톱니 버튼)가 가는 곳: 보이는 첫 메뉴 */
export function adminEntryPath(groups) {
  return groups[0]?.items[0]?.to ?? null;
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
        side: { title: menu.side.title, action, groups },
        to: groups[0]?.items[0]?.to ?? action?.to ?? menu.paths[0],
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
  if (pathname !== pathOf(item.to)) return false;
  if (item.box === undefined) return true;
  const param = new URLSearchParams(search).get('box');
  const current = INBOX_BOXES.some((b) => b.key === param) ? param : 'todo';
  return item.box === current;
}
