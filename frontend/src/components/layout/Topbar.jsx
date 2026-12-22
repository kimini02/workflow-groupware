import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Menu, Settings } from 'lucide-react';
import { useShellStore } from '@/store/shellStore';
import { cn } from '@/lib/cn';
import { NotificationMenu, UserMenu } from './HeaderParts';

/** 머리 아이콘 (디자인 파일의 그림 그대로) */
const ICON_PATHS = {
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </>
  ),
  org: (
    <>
      <rect x="9" y="3" width="6" height="5" rx="1" />
      <rect x="3" y="16" width="6" height="5" rx="1" />
      <rect x="15" y="16" width="6" height="5" rx="1" />
      <path d="M12 8v4M6 16v-4h12v4" />
    </>
  ),
  chat: (
    <>
      <path d="M5 5h14a1 1 0 011 1v9a1 1 0 01-1 1h-7l-4 3v-3H5a1 1 0 01-1-1V6a1 1 0 011-1z" />
      <path d="M8 10h8M8 13h5" />
    </>
  ),
};

export function HeaderIcon({ name, light = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn('fill-none stroke-current', light ? 'h-[21px] w-[21px]' : 'h-[19px] w-[19px]')}
      strokeWidth={light ? 1.7 : 1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

/** 검색·조직도·메신저 아이콘 (두 틀의 업무 공간 머리와 홈 머리가 함께 씀) */
export function HeaderShortcuts({ light = false }) {
  const { pathname } = useLocation();
  const unread = useShellStore((s) => s.messengerUnread);
  const base = cn(
    'relative flex h-9 w-9 items-center justify-center rounded transition-colors',
    light ? 'text-white hover:bg-white/10' : 'text-ink-3 hover:bg-gray-100 hover:text-ink',
  );
  const on = (path) => pathname.startsWith(path) && !light && 'text-brand-strong';
  return (
    <>
      <button type="button" className={base} aria-label="검색">
        <HeaderIcon name="search" light={light} />
      </button>
      <Link to="/org-chart" className={cn(base, on('/org-chart'))} aria-label="조직도">
        <HeaderIcon name="org" light={light} />
      </Link>
      <Link to="/chat" className={cn(base, on('/chat'))} aria-label="메신저">
        <HeaderIcon name="chat" light={light} />
        {unread > 0 && (
          <span className="absolute right-[1.5px] top-[2.5px] flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-badge px-[3px] text-[9.5px] font-bold tabular-nums text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </Link>
    </>
  );
}

function HeaderLogo({ compactOnMobile }) {
  return (
    <Link to="/home" className="flex shrink-0 items-center gap-[9px]" aria-label="WorkFlow 홈">
      <span className="flex h-[30px] w-[30px] items-center justify-center rounded-md bg-brand text-lg font-black text-white">
        W
      </span>
      <span className={cn('text-[22px] font-extrabold text-brand-strong', compactOnMobile && 'hidden sm:inline')}>
        WorkFlow
      </span>
    </Link>
  );
}

const topMenuClass = (isActive) =>
  cn('whitespace-nowrap text-[15px]', isActive ? 'font-extrabold text-brand-strong' : 'text-ink-2 hover:text-ink');

/**
 * 머리 (두 틀 공통)
 * - 업무 공간: 로고 + 위 메뉴 + 알림·관리자 센터(톱니)·내 메뉴. lg 미만에서는 위 메뉴가 아래 줄에서 가로로 밀립니다.
 * - 관리자 센터: 로고 + '관리자 센터' 표시 + 업무 공간으로 + 알림·내 메뉴. 위 메뉴 줄 없음.
 * 시연 모드의 안내 띠(DemoBar)는 이 머리 맨 위에 붙어 함께 고정됩니다.
 */
export default function Topbar({ nav, demoBar, canOpenNav, onOpenNav, onOpenProfile }) {
  const { area, menus, activeMenu, adminEntry } = nav;
  const admin = area === 'admin';

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white leading-[normal]">
      {demoBar}
      <div className="flex h-[65px] items-center gap-3 px-4 lg:gap-10 lg:px-[30px]">
        {canOpenNav && (
          <button
            type="button"
            onClick={onOpenNav}
            className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded text-ink-3 hover:bg-gray-100 lg:hidden"
            aria-label="메뉴 열기"
          >
            <Menu size={20} />
          </button>
        )}

        <HeaderLogo compactOnMobile={admin} />

        {admin ? (
          <span className="shrink-0 rounded bg-ink px-2 py-[3px] text-[13px] font-extrabold text-white lg:-ml-7">
            관리자 센터
          </span>
        ) : (
          <nav className="hidden gap-[25px] lg:flex" aria-label="업무 공간 메뉴">
            {menus.map((menu) => (
              <Link
                key={menu.key}
                to={menu.to}
                className={topMenuClass(menu === activeMenu)}
                aria-current={menu === activeMenu ? 'page' : undefined}
              >
                {menu.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="ml-auto flex items-center gap-[5px]">
          {admin && (
            <Link
              to="/home"
              className="mr-1 hidden items-center gap-0.5 text-sm font-semibold text-ink-2 hover:text-ink sm:flex"
            >
              업무 공간으로 <ChevronRight size={15} />
            </Link>
          )}
          {!admin && <HeaderShortcuts />}
          <NotificationMenu />
          {!admin && adminEntry && (
            <Link
              to={adminEntry}
              className="flex h-9 w-9 items-center justify-center rounded text-ink-3 transition-colors hover:bg-gray-100 hover:text-ink"
              aria-label="관리자 센터"
              title="관리자 센터"
            >
              <Settings size={19} strokeWidth={1.6} />
            </Link>
          )}
          <UserMenu onOpenProfile={onOpenProfile} />
        </div>
      </div>

      {!admin && (
        <nav
          className="flex gap-6 overflow-x-auto border-t border-line-soft px-4 lg:hidden"
          aria-label="업무 공간 메뉴(좁은 화면)"
        >
          {menus.map((menu) => (
            <Link
              key={menu.key}
              to={menu.to}
              className={cn(topMenuClass(menu === activeMenu), 'py-2.5')}
              aria-current={menu === activeMenu ? 'page' : undefined}
            >
              {menu.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
