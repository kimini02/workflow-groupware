import { useEffect } from 'react';
import Flo from '@/components/assistant/Flo';
import '@/pages/design/detail.css';

/** 비어 있음: 플로(calm 64px) + 한 줄 + 필요하면 주 버튼 */
export function DtEmpty({ text = '아직 내용이 없어요', action }) {
  return (
    <div className="dt-em">
      <Flo mood="calm" size={64} />
      <p>{text}</p>
      {action}
    </div>
  );
}

/** 불러오는 중: 회색 막대 3~5줄 */
export function DtSkeleton({ rows = 4 }) {
  return (
    <div className="dt-sk" aria-busy="true" aria-label="불러오는 중">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} />
      ))}
    </div>
  );
}

/** 오류: "불러오지 못했어요" + 다시 불러오기 */
export function DtError({ onRetry, text = '불러오지 못했어요' }) {
  return (
    <div className="dt-em">
      <Flo mood="sorry" size={64} />
      <p>{text}</p>
      {onRetry && (
        <button type="button" className="dt-btn" onClick={onRetry}>
          다시 불러오기
        </button>
      )}
    </div>
  );
}

/** 준비 중(실제 서버에 API 없음) 한 줄 */
export function DtSoon() {
  return (
    <div className="dt-em">
      <Flo mood="sorry" size={64} />
      <p>준비 중인 기능이에요</p>
    </div>
  );
}

/** 목록 상태를 한 번에: 불러오는 중 / 오류 / 준비 중 / 비어 있음 / 내용 */
export function DtState({ loading, error, missing, empty, emptyText, emptyAction, onRetry, children }) {
  if (missing) return <DtSoon />;
  if (error) return <DtError onRetry={onRetry} />;
  if (loading) return <DtSkeleton />;
  if (empty) return <DtEmpty text={emptyText} action={emptyAction} />;
  return children;
}

/** 쪽 나누기: 현재 쪽 둘레 5개 */
export function DtPager({ page, pages, total, from, to, label = '', onPage }) {
  if (!total) return null;
  const start = Math.max(0, Math.min(page - 2, pages - 5));
  const nums = Array.from({ length: Math.min(5, pages) }, (_, i) => start + i);
  return (
    <div className="pgn">
      <span>
        {label}
        {total}건 중 {from}–{to}
      </span>
      {pages > 1 && (
        <div className="pages">
          {nums.map((n) => (
            <button key={n} type="button" className={n === page ? 'on' : ''} onClick={() => onPage(n)}>
              {n + 1}
            </button>
          ))}
          {page < pages - 1 && (
            <button type="button" onClick={() => onPage(page + 1)} aria-label="다음 쪽">
              ›
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** P5 팝업: 뒤 어둡게 · 위 110px · 너비 520(확인 창 sm=400) */
export function DtModal({ title, size, onClose, children, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <>
      <div className="dt-dim" onClick={onClose} />
      <div className={`dt-md${size === 'sm' ? ' sm' : ''} pg-Dt`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="mh">
          <h3>{title}</h3>
          <button type="button" onClick={onClose} aria-label="닫기">
            ×
          </button>
        </div>
        <div className="mb">{children}</div>
        {footer && <div className="mf">{footer}</div>}
      </div>
    </>
  );
}

export const SearchIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="i">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);
