import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { approvalDocumentApi, approvalInboxApi } from '@/api/approval';
import { leaveApi } from '@/api/leave';
import { useAuthStore } from '@/store/authStore';
import { useApprovalStore } from '@/store/approvalStore';
import { MENU } from '@/lib/permissions';
import { DOC_STATUS_META, LEDGER_TYPE_META, formatDate, formatDays, formatSignedDays } from '@/lib/approval';
import { getErrorMessage } from '@/lib/errors';
import { confirm } from '@/lib/confirm';
import { toast } from '@/lib/toast';
import { DtError, DtSkeleton } from '@/components/detail/Dt';
import '@/pages/design/detail.css';

const TYPE_FILTERS = [
  { value: '', label: '전체' },
  { value: 'GRANT', label: '부여' },
  { value: 'USE', label: '사용' },
  { value: 'RESERVE', label: '예약' },
  { value: 'RELEASE', label: '예약 해제' },
  { value: 'ADJUST', label: '조정' },
];

export default function MyLeavePage() {
  const navigate = useNavigate();
  const canDraft = useAuthStore((s) => s.can(MENU.APPROVAL_DRAFT, 'C'));
  const canInbox = useAuthStore((s) => s.can(MENU.APPROVAL_INBOX));
  const refreshCounts = useApprovalStore((s) => s.refresh);
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [type, setType] = useState('');
  const [balance, setBalance] = useState(null);
  const [ledger, setLedger] = useState(null);
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    try {
      const [b, l] = await Promise.all([leaveApi.balance(year), leaveApi.ledger(year, type)]);
      setBalance(b);
      setLedger(l);
      setError(false);
    } catch {
      setError(true);
    }
  }, [year, type]);

  const loadRequests = useCallback(() => {
    if (!canInbox) return;
    approvalInboxApi
      .list({ box: 'mine', formCode: 'LEAVE', page: 0, size: 6 })
      .then((r) => setRequests(r.content || []))
      .catch(() => setRequests([]));
  }, [canInbox]);

  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const withdraw = async (doc) => {
    const ok = await confirm({
      title: `${doc.docNo}를 회수할까요?`,
      description: '아무도 결재하지 않은 동안만 회수할 수 있습니다. 예약한 연차는 바로 돌려받습니다.',
      confirmText: '회수',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await approvalDocumentApi.withdraw(doc.id);
      toast.success(
        `${doc.docNo}를 회수했습니다. 예약했던 연차를 돌려받았고, ${doc.currentApprover ? `${doc.currentApprover.name} ${doc.currentApprover.title}의 결재함에서도 빠졌습니다.` : '결재함에서도 빠졌습니다.'}`,
      );
      load();
      loadRequests();
      refreshCounts();
    } catch (err) {
      toast.error(getErrorMessage(err));
      loadRequests();
    }
  };

  if (error)
    return (
      <div className="pg-Dt">
        <DtError onRetry={load} />
      </div>
    );
  if (!balance || !ledger)
    return (
      <div className="pg-Dt">
        <DtSkeleton rows={5} />
      </div>
    );

  // 아직 아무도 결재하지 않은 진행 중 문서만 회수 가능 (진행 점: 기안 다음이 모두 대기·건너뜀)
  const withdrawable = (r) => r.status === 'IN_PROGRESS' && !r.steps.slice(1).includes('DONE');

  const num = (d) => formatDays(d).replace('일', '');
  const TONE = { green: 'gn', red: 'rd', amber: 'or', blue: 'bl', gray: '' };
  const STATUS_CLS = { APPROVED: 'ok', REJECTED: 'no', IN_PROGRESS: 'ok', WITHDRAWN: 'wt', DRAFT: 'wt' };

  return (
    <div className="pg-Dt">
      <div className="tt">
        <h1>내 연차</h1>
        <div className="acts">
          <select
            className="in"
            style={{ width: 100, height: 36 }}
            aria-label="연도"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {[thisYear, thisYear - 1, thisYear - 2].map((y) => (
              <option key={y} value={y}>
                {y}년
              </option>
            ))}
          </select>
          {canDraft && (
            <button type="button" className="b p" onClick={() => navigate('/approvals/new?form=LEAVE')}>
              휴가 신청
            </button>
          )}
        </div>
      </div>
      <p className="sub" style={{ margin: '6px 0 0', fontSize: 13.5, color: '#6b7684' }}>
        {year}년 연차를 얼마나 받고 썼는지, 그 기록을 한 줄씩 보여줍니다.
      </p>

      <div className="kpi" style={{ '--n': 4 }}>
        <div>
          <span>올해 부여</span>
          <b>
            {num(balance.granted)}
            <small>일</small>
          </b>
        </div>
        <div>
          <span>사용</span>
          <b>
            {num(balance.used)}
            <small>일</small>
          </b>
        </div>
        <div>
          <span>결재 중 (예약)</span>
          <b style={{ color: balance.reserved > 0 ? '#b45309' : undefined }}>
            {num(balance.reserved)}
            <small>일</small>
          </b>
        </div>
        <div>
          <span>사용 가능</span>
          <b style={{ color: '#1d4f98' }}>
            {num(balance.available)}
            <small>일</small>
          </b>
        </div>
      </div>

      <div className="tabs" role="tablist" aria-label="원장 구분">
        {TYPE_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={type === f.value}
            className={type === f.value ? 'on' : ''}
            onClick={() => setType(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="tbl" style={{ '--cols': '110px 90px minmax(0,1fr) 140px 80px 80px' }}>
        <div className="tr th">
          <span>날짜</span>
          <span>구분</span>
          <span>내용</span>
          <span>문서</span>
          <span className="r">증감</span>
          <span className="r">잔여</span>
        </div>
        {ledger.length === 0 ? (
          <p className="hint" style={{ padding: '28px 8px', textAlign: 'center' }}>
            {type ? '이 구분의 기록이 없어요' : `${year}년 기록이 없어요`}
          </p>
        ) : (
          ledger.map((l) => {
            const meta = LEDGER_TYPE_META[l.type] || { label: l.type, tone: 'gray' };
            return (
              <div className="tr" key={l.id ?? `${l.date}-${l.type}-${l.balance}`}>
                <span className="m">{formatDate(l.date)}</span>
                <span>
                  <em className={`tag ${TONE[meta.tone] || ''}`}>{meta.label}</em>
                </span>
                <span className="ell">{l.memo || '-'}</span>
                <span className="m">
                  {l.document ? (
                    <Link to={`/approvals/${l.document.id}`} style={{ color: '#1d4f98' }}>
                      {l.document.docNo}
                    </Link>
                  ) : (
                    '자동'
                  )}
                </span>
                <span
                  className="r"
                  style={{ color: l.days > 0 ? '#1a7f4b' : l.days < 0 ? '#e03a3e' : '#6b7684', fontWeight: 700 }}
                >
                  {formatSignedDays(l.days)}
                </span>
                <span className="r">{num(l.balance)}</span>
              </div>
            );
          })
        )}
      </div>
      <p className="hint" style={{ margin: '10px 8px 0' }}>
        기록은 고치지 않고 쌓기만 하며, 취소도 반대 기록으로 남깁니다. 원장 합계와 사용 가능 일수는 항상 같습니다(합계{' '}
        {formatDays(balance.available)}).
      </p>

      <div className="tt" style={{ marginTop: 36 }}>
        <h1 style={{ fontSize: 18 }}>신청 내역</h1>
        {canInbox && (
          <Link to="/approvals?box=mine" className="lnk bl">
            전체 보기
          </Link>
        )}
      </div>
      <div className="tbl" style={{ '--cols': '150px minmax(0,1fr) 90px 150px 90px', marginTop: 10 }}>
        <div className="tr th">
          <span>문서 번호</span>
          <span>제목</span>
          <span>상태</span>
          <span>결재 차례</span>
          <span />
        </div>
        {requests.length === 0 ? (
          <p className="hint" style={{ padding: '24px 8px', textAlign: 'center' }}>
            올린 휴가 신청이 없어요
          </p>
        ) : (
          requests.map((r) => (
            <div className="tr" key={r.id}>
              <span className="m">{r.docNo}</span>
              <Link to={`/approvals/${r.id}`} className="ell">
                <b>{r.title}</b>
              </Link>
              <span className={`st ${STATUS_CLS[r.status] || ''}`}>{DOC_STATUS_META[r.status]?.label || r.status}</span>
              <span className="m">
                {r.currentApprover ? `${r.currentApprover.name} ${r.currentApprover.title}` : '-'}
              </span>
              <span className="r">
                {withdrawable(r) && (
                  <button type="button" className="lnk rd" onClick={() => withdraw(r)}>
                    회수하기
                  </button>
                )}
              </span>
            </div>
          ))
        )}
      </div>
      <p className="hint" style={{ margin: '10px 8px 0' }}>
        아무도 결재하지 않은 동안만 회수할 수 있습니다.
      </p>
    </div>
  );
}
