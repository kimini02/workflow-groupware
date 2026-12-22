import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useAssistantStore } from '@/store/assistantStore';
import { useShellStore } from '@/store/shellStore';
import { getRoleInfo } from '@/lib/roles';
import OrgTreeSide from './OrgTreeSide';
import { hasPermission } from '@/lib/permissions';
import { adminEntryPath, findActiveMenu, getAdminGroups, getWorkspaceMenus, resolveArea } from './navigation';

/**
 * 지금 경로와 권한에 맞는 화면 틀 정보
 *  - area: 'work'(업무 공간) | 'admin'(관리자 센터)
 *  - menus / activeMenu: 업무 공간 위 메뉴와 지금 선택된 메뉴
 *  - adminGroups / adminEntry: 관리자 센터 왼쪽 메뉴 묶음과 톱니 버튼이 가는 곳 (없으면 톱니 버튼 숨김)
 */
export function useNavigation() {
  const { pathname, search } = useLocation();
  const user = useAuthStore((s) => s.user);
  const permissions = useAuthStore((s) => s.permissions);
  const demo = useAuthStore((s) => s.demo);
  const assistant = useAssistantStore((s) => s.available === true) && !demo;
  const projects = useShellStore((s) => s.projects);
  const recent = useAssistantStore((s) => s.recent);
  const { isChief, isTeamLeader } = getRoleInfo(user);

  const ctx = useMemo(
    () => ({
      can: (menu, action = 'V') => hasPermission(permissions, menu, action),
      scopeOf: (menu) => permissions?.[menu]?.scope ?? null,
      isChief,
      isTeamLeader,
      assistant,
      projects,
      teamName: user?.department?.name || user?.departmentName || null,
      recentQuestions: recent.map((q) => ({ label: q, to: `/assistant?q=${encodeURIComponent(q)}`, type: 'question' })),
    }),
    [permissions, isChief, isTeamLeader, assistant, projects, recent, user?.department?.name, user?.departmentName],
  );

  return useMemo(() => {
    const menus = getWorkspaceMenus(ctx);
    const adminGroups = getAdminGroups(ctx);
    return {
      pathname,
      search,
      area: resolveArea(pathname, ctx),
      menus,
      activeMenu: findActiveMenu(menus, pathname),
      adminGroups,
      adminEntry: adminEntryPath(adminGroups),
    };
  }, [ctx, pathname, search]);
}

/** 왼쪽 메뉴에 보여 줄 내용 (없으면 null). 업무 공간은 위 메뉴별 하위 메뉴, 관리자 센터는 메뉴 묶음 */
export function getSideContent(nav) {
  if (nav.area === 'admin') return { kind: 'admin', groups: nav.adminGroups };
  // 조직도 목록(⑦-12b)은 왼쪽에 부서 트리를 둡니다. 조직도 그림(⑦-12)은 왼쪽 칸이 없습니다.
  if (nav.pathname === '/org-chart/list') return { kind: 'work', title: '조직도', groups: [], component: OrgTreeSide };
  const side = nav.activeMenu?.side;
  return side ? { kind: 'work', ...side } : null;
}

/** 제목만 있는 하위 메뉴(캘린더·프로젝트)는 서랍을 열 이유가 없습니다. */
export const hasSideItems = (content) =>
  Boolean(content && (content.component || content.groups.length > 0 || content.action || content.kind === 'admin'));
