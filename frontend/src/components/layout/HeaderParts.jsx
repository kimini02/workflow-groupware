import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, ChevronRight, KeyRound, LogOut, UserRound, Inbox } from 'lucide-react';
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

/** 아바타: 사진이 있으면 사진, 없으면 이름 첫 글자 */
export function Avatar({ user, name, light = false, size = 30 }) {
  return (
    <span
      style={{ width: size, height: size }}
      className={cn(
        'flex items-center justify-center overflow-hidden rounded-full bg-[#e8eef7] text-[13px] font-extrabold text-brand-strong',
        light ? 'shadow-[0_0_0_1.5px_rgba(255,255,255,.9)]' : 'shadow-[0_0_0_1px_#e5e8eb]',
      )}
    >
      {user?.avatarUrl ? (
        <img src={user.avatarUrl} alt="" className="block h-full w-full object-cover" />
      ) : (
        name?.trim()?.charAt(0) || '?'
      )}
    </span>
  );
}

const panelClass =
  'absolute right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-overlay';

/** 앱 안 알림 (명세 13번 6장) */
export function NotificationMenu({ light = false, home = false }) {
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
      {home ? (
        <button type="button" onClick={() => setOpen((v) => !v)} className="ib" aria-label="알림">
          <svg viewBox="0 0 24 24">
            <path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15zM10 20.5a2 2 0 004 0" />
          </svg>
          {unread > 0 && <em>{unread > 99 ? '99+' : unread}</em>}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={cn(
            'relative flex h-9 w-9 items-center justify-center rounded transition-colors',
            light ? 'text-white hover:bg-white/10' : 'text-ink-3 hover:bg-gray-100 hover:text-ink',
            open && (light ? 'bg-white/10' : 'bg-gray-100 text-ink'),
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
      )}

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

export function UserMenu({ onOpenProfile, light = false, home = false }) {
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
      {home ? (
        <button type="button" onClick={() => setOpen((v) => !v)} className="av" aria-label={`${name} 메뉴`}>
          {user?.avatarUrl ? <img src={user.avatarUrl} alt="" /> : name?.trim()?.charAt(0) || '?'}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={cn(
            'ml-2 flex h-[30px] w-[30px] items-center justify-center rounded-full transition-colors',
            open && 'bg-gray-100',
          )}
          aria-label={`${name} 메뉴`}
        >
          <Avatar user={user} name={name} light={light} />
        </button>
      )}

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
