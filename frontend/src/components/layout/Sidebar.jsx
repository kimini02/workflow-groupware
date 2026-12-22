import { Link } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
import { useApprovalStore } from '@/store/approvalStore';
import { cn } from '@/lib/cn';
import { isItemActive } from './navigation';
import { hasSideItems } from './useNavigation';

function Count({ value, demo, active }) {
  if (!value) return null;
  return (
    <span
      data-demo={demo}
      className={cn(
        'ml-auto tabular-nums',
        active ? 'text-xs font-bold text-brand-strong' : 'text-[12.5px] font-medium text-ink-4',
      )}
    >
      {value}
    </span>
  );
}

/** 왼쪽 메뉴 본체 (큰 화면의 고정 칸과 좁은 화면의 서랍이 같이 씀) */
function SideList({ content, nav, onNavigate }) {
  const pendingCount = useApprovalStore((s) => s.counts.todo || 0);
  const admin = content.kind === 'admin';
  const { pathname, search } = nav;

  return (
    <nav className="leading-[normal]" aria-label={admin ? '관리자 센터 메뉴' : `${content.title} 메뉴`}>
      {!admin && <h2 className="mb-[22px] ml-2.5 text-[21px] font-extrabold text-ink">{content.title}</h2>}

      {!admin && content.action && (
        <Link
          to={content.action.to}
          onClick={onNavigate}
          className="flex h-[38px] items-center justify-center gap-2 rounded bg-brand text-sm font-bold text-white hover:opacity-90"
        >
          <Plus size={16} strokeWidth={2.2} /> {content.action.label}
        </Link>
      )}

      {content.groups.map((group, index) => {
        const first = index === 0 && (admin || !content.action);
        return (
          <section key={group.title ?? index}>
            {group.title && (
              <p
                className={cn(
                  'mx-2.5',
                  admin ? 'mb-1.5 text-[12.5px] font-bold text-ink-3' : 'mb-2 text-xs text-ink-4',
                  first ? 'mt-0' : admin ? 'mt-5' : 'mt-[26px]',
                )}
              >
                {group.title}
              </p>
            )}
            <ul>
              {group.items.map((item) => {
                const active = isItemActive(item, pathname, search);
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={onNavigate}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'mb-0.5 flex items-center rounded px-2.5 text-sm',
                        admin ? 'h-9' : 'h-[39px]',
                        active ? 'bg-brand-soft font-extrabold text-brand-strong' : 'text-ink-2 hover:bg-gray-100',
                      )}
                    >
                      {item.label}
                      <Count
                        active={active}
                        value={item.badge === 'approvals' ? pendingCount : 0}
                        demo={item.badge === 'approvals' ? 'approvals-badge' : undefined}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </nav>
  );
}

/**
 * 왼쪽 하위 메뉴
 * - lg 이상: 업무 공간 폭 215px, 관리자 센터 폭 230px(바탕 #fbfbfc)의 고정 칸. 홈처럼 내용이 없으면 칸 자체가 없습니다.
 * - lg 미만: 햄버거로 여는 서랍
 */
export default function Sidebar({ nav, content, open, onClose }) {
  if (!content) return null;
  const admin = content.kind === 'admin';
  const showItems = admin || hasSideItems(content) || content.title;

  return (
    <>
      <aside
        className={cn(
          'sticky top-[66px] hidden h-[calc(100vh-66px)] shrink-0 self-start overflow-y-auto border-r border-line px-4 lg:block',
          admin ? 'w-[230px] bg-[#fbfbfc] pt-[26px]' : 'w-[215px] bg-white pt-7',
        )}
      >
        {showItems && <SideList content={content} nav={nav} />}
      </aside>

      {open && hasSideItems(content) && (
        <div className="lg:hidden">
          <div className="fixed inset-0 z-40 bg-gray-900/30" onClick={onClose} />
          <aside
            className={cn(
              'fixed inset-y-0 left-0 z-50 w-[260px] overflow-y-auto px-4 pb-6 pt-6',
              admin ? 'bg-[#fbfbfc]' : 'bg-white',
            )}
          >
            {admin && (
              <Link
                to="/home"
                onClick={onClose}
                className="mb-5 flex items-center gap-0.5 px-2.5 text-sm font-semibold text-ink-2"
              >
                업무 공간으로 <ChevronRight size={15} />
              </Link>
            )}
            <SideList content={content} nav={nav} onNavigate={onClose} />
          </aside>
        </div>
      )}
    </>
  );
}
