import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ChevronRight, KeyRound, LogOut, Menu, Settings, UserRound, Inbox } from 'lucide-react';
import { notificationApi } from '@/api/notification';
import { useAuthStore } from '@/store/authStore';
import { useApprovalStore } from '@/store/approvalStore';
import { getRoleInfo, getDisplayName } from '@/lib/roles';
import { MENU } from '@/lib/permissions';
import { NOTIFICATION_TYPE_META, formatDateTime } from '@/lib/approval';
import { confirm } from '@/lib/confirm';
import { cn } from '@/lib/cn';

/** 바깥 클릭 시 닫히는 드롭다운 상태 */
function useDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return { open, setOpen, ref };
}

const panelClass =
  'absolute right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-overlay';

/** 앱 안 알림 (명세 13번 6장) */
function NotificationMenu() {
  const navigate = useNavigate();
  const canInbox = useAuthStore((s) => s.can(MENU.APPROVAL_INBOX));
  const unread = useApprovalStore((s) => s.unread);
  const todo = useApprovalStore((s) => s.counts.todo || 0);
  const refresh = useApprovalStore((s) => s.refresh);
  const { open, setOpen, ref } = useDropdown();
  const [items, setItems] = useState(null);

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    notificationApi
      .list({ page: 0, size: 10 })
      .then((r) => alive && setItems(r.content || []))
      .catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, [open]);

  const openItem = async (n) => {
    setOpen(false);
    if (!n.read) {
      await notificationApi.read(n.id).catch(() => {});
      refresh();
    }
    navigate(n.link);
  };

  const readAll = async () => {
    await notificationApi.readAll().catch(() => {});
    setItems((list) => list?.map((n) => ({ ...n, read: true })));
    refresh();
  };

  const goApprovals = () => {
    setOpen(false);
    navigate('/approvals');
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'relative flex h-9 w-9 items-center justify-center rounded text-ink-3 transition-colors hover:bg-gray-100 hover:text-ink',
          open && 'bg-gray-100 text-ink',
        )}
        aria-label="알림"
      >
        <Bell size={19} strokeWidth={1.6} />
        {unread > 0 && (
          <span className="absolute right-[1.5px] top-[2.5px] flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-badge px-[3px] text-[9.5px] font-bold tabular-nums text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className={cn(panelClass, 'w-80')}>
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <p className="text-sm font-semibold text-gray-900">알림</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={readAll}
                className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800"
              >
                <CheckCheck size={14} /> 모두 읽음
              </button>
            )}
          </div>

          {items === null ? (
            <p className="px-4 py-8 text-center text-[13px] text-gray-400">불러오는 중…</p>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
              <Inbox size={20} className="text-gray-300" />
              <p className="text-[13px] text-gray-500">새로운 알림이 없습니다.</p>
            </div>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1">
              {items.map((n) => {
                const meta = NOTIFICATION_TYPE_META[n.type] || { label: '알림', dot: 'bg-gray-400' };
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => openItem(n)}
                      className={cn(
                        'flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-gray-50',
                        !n.read && 'bg-blue-50/40',
                      )}
                    >
                      <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-gray-200' : meta.dot)} />
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn('block text-[13px]', n.read ? 'text-gray-600' : 'font-medium text-gray-900')}
                        >
                          {meta.sentence ? meta.sentence(n.title) : n.title}
                        </span>
                        <span className="block text-xs text-gray-500">
                          {meta.label} · {formatDateTime(n.createdAt)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {canInbox && (
            <button
              type="button"
              onClick={goApprovals}
              className="flex w-full items-center justify-center gap-1 border-t border-gray-100 py-2.5 text-[13px] font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            >
              결재함 바로가기{todo > 0 && ` · 결재 대기 ${todo}건`} <ChevronRight size={14} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function UserMenu({ onOpenProfile }) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { roleLabel } = getRoleInfo(user);
  const { open, setOpen, ref } = useDropdown();
  const name = getDisplayName(user);

  const handleLogout = async () => {
    setOpen(false);
    const ok = await confirm({ title: '로그아웃 하시겠습니까?', confirmText: '로그아웃' });
    if (ok) logout();
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'ml-2 flex h-[30px] w-[30px] items-center justify-center rounded-full transition-colors',
          open && 'bg-gray-100',
        )}
        aria-label={`${name} 메뉴`}
      >
        <span className="flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[#e8eef7] text-[13px] font-extrabold text-brand-strong shadow-[0_0_0_1px_#e5e8eb]">
          {name?.trim()?.charAt(0) || '?'}
        </span>
      </button>

      {open && (
        <div className={cn(panelClass, 'w-60')}>
          <div className="border-b border-gray-100 px-4 py-3">
            <p className="text-sm font-semibold text-gray-900">{name}</p>
            <p className="mt-0.5 text-xs text-gray-500">
              {[user?.department?.name || user?.departmentName, user?.position || roleLabel]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {user?.email && <p className="mt-0.5 truncate text-xs text-gray-400">{user.email}</p>}
          </div>
          <div className="py-1">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenProfile();
              }}
              className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              <UserRound size={16} className="text-gray-400" /> 내 프로필
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate('/me/password');
              }}
              className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              <KeyRound size={16} className="text-gray-400" /> 비밀번호 변경
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              <LogOut size={16} className="text-gray-400" /> 로그아웃
            </button>
          </div>
        </div>
      )}
    </div>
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
