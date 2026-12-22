import { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useApprovalStore } from '@/store/approvalStore';
import { useAssistantStore } from '@/store/assistantStore';
import { PageLoader } from '@/components/ui';
import PageErrorBoundary from './PageErrorBoundary';
import ProfileModal from './ProfileModal';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import DemoBar from '@/components/demo/DemoBar';
import DemoGuide from '@/components/demo/DemoGuide';
import { getSideContent, hasSideItems, useNavigation } from './useNavigation';

/**
 * 로그인 후 모든 화면(관리소장/팀장/사원)이 공유하는 레이아웃 (v2)
 * 머리 + 왼쪽 하위 메뉴 + 본문(Outlet). 현재 경로에 따라 틀이 둘 중 하나로 바뀝니다.
 *  - 업무 공간: 위 메뉴 + 메뉴별 왼쪽 메뉴 (홈은 왼쪽 메뉴 없이 본문 전체 폭)
 *  - 관리자 센터: 머리의 톱니 버튼으로 들어가는 별도 틀 (권한 가드는 각 Route 의 RequirePermission)
 */
export default function AppLayout() {
  const { user } = useAuthStore();
  const demo = useAuthStore((s) => s.demo);
  const permissions = useAuthStore((s) => s.permissions);
  const refresh = useApprovalStore((s) => s.refresh);
  const checkAssistant = useAssistantStore((s) => s.check);
  const [navOpen, setNavOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { pathname } = useLocation();
  const nav = useNavigation();
  const sideContent = getSideContent(nav);

  // 결재 대기 건수·안 읽은 알림 (왼쪽 메뉴 건수, 상단 알림). 1분마다, 창으로 돌아올 때 다시 읽음
  useEffect(() => {
    if (!user || !permissions) return undefined;
    refresh();
    const timer = setInterval(refresh, 60_000);
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [user, permissions, refresh]);

  // AI 비서 메뉴를 보일지 한 번 확인합니다. 시연 사용자는 서버에서 막혀 있어 묻지 않습니다.
  useEffect(() => {
    if (user && permissions && !demo) checkAssistant();
  }, [user, permissions, demo, checkAssistant]);

  // 서랍이 열린 채 다른 틀로 넘어가도 닫아 둡니다.
  useEffect(() => setNavOpen(false), [pathname]);

  return (
    <div className="min-h-screen bg-white">
      <Topbar
        nav={nav}
        demoBar={demo ? <DemoBar /> : null}
        canOpenNav={hasSideItems(sideContent)}
        onOpenNav={() => setNavOpen(true)}
        onOpenProfile={() => setProfileOpen(true)}
      />

      <div className="flex">
        <Sidebar nav={nav} content={sideContent} open={navOpen} onClose={() => setNavOpen(false)} />
        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:pl-[35px] lg:pr-[34px]">
            <PageErrorBoundary resetKey={pathname}>
              <Suspense fallback={<PageLoader />}>
                <Outlet />
              </Suspense>
            </PageErrorBoundary>
          </div>
        </main>
      </div>

      <ProfileModal isOpen={profileOpen} onClose={() => setProfileOpen(false)} user={user} />
      {demo && <DemoGuide />}
    </div>
  );
}
