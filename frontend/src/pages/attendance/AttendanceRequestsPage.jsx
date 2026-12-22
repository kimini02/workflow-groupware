import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { approvalInboxApi } from '@/api/approval';
import { isMissing } from '@/lib/missing';
import { DtState, DtPager, SearchIcon } from '@/components/detail/Dt';

const FORMS = ['LEAVE', 'ATTENDANCE_FIX', 'OVERTIME', 'FIELD_WORK'];
const TABS = [
  ['all', '전체'],
  ['LEAVE', '휴가'],
  ['ATTENDANCE_FIX', '정정'],
  ['OVERTIME', '연장'],
  ['FIELD_WORK', '외근·출장'],
];
const STATUS = {
  IN_PROGRESS: ['대기', 'wt'],
  APPROVED: ['승인', 'ok'],
  REJECTED: ['반려', 'no'],
  WITHDRAWN: ['회수', ''],
};
const SIZE = 10;
const dot = (v) => (v ? `${v.slice(5, 7)}.${v.slice(8, 10)}` : '');

/** 신청 내역 (P1, 줄 모양은 ⑦-3b '최근 신청 내역'): 내가 올린 휴가·정정·연장·외근 문서 */
export default function AttendanceRequestsPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);
  const [missing, setMissing] = useState(false);
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setRows(null);
    setError(false);
    approvalInboxApi
      .list({ box: 'mine', page: 0, size: 100 })
      .then((r) => alive && setRows((r.content || []).filter((d) => FORMS.includes(d.formCode))))
      .catch((err) => alive && (isMissing(err) ? setMissing(true) : setError(true)));
    return () => {
      alive = false;
    };
  }, [tick]);

  const shown = useMemo(
    () =>
      (rows || [])
        .filter((r) => tab === 'all' || r.formCode === tab)
        .filter((r) => !q.trim() || r.title.includes(q.trim()) || (r.summary || '').includes(q.trim()))
        .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || '')),
    [rows, tab, q],
  );
  const pages = Math.max(1, Math.ceil(shown.length / SIZE));
  const cur = Math.min(page, pages - 1);
  const view = shown.slice(cur * SIZE, cur * SIZE + SIZE);
  const count = (code) => (rows || []).filter((r) => code === 'all' || r.formCode === code).length;

  return (
    <div className="pg-Dt pg-root">
      <main className="main">
        <div className="tt">
          <h1>
            신청 내역<span>{rows ? `${rows.length}건` : ''}</span>
          </h1>
          <label className="sch">
            <SearchIcon />
            <input
              placeholder="제목·내용 검색"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
            />
          </label>
        </div>
        <div className="tabs">
          {TABS.map(([code, label]) => (
            <button
              key={code}
              type="button"
              className={tab === code ? 'on' : ''}
              onClick={() => {
                setTab(code);
                setPage(0);
              }}
            >
              {label}
              {rows && <em>{count(code)}</em>}
            </button>
          ))}
        </div>
        <div className="tbl" style={{ '--cols': '64px minmax(0,1fr) 260px 80px' }}>
          <div className="tr th">
            <span>신청일</span>
            <span>내용</span>
            <span>결재</span>
            <span className="r">상태</span>
          </div>
          <DtState
            loading={!rows && !error && !missing}
            error={error}
            missing={missing}
            onRetry={() => setTick((n) => n + 1)}
            empty={rows && shown.length === 0}
            emptyText={q || tab !== 'all' ? '조건에 맞는 신청이 없어요' : '아직 올린 신청이 없어요'}
          >
            {view.map((r) => {
              const [label, tone] = STATUS[r.status] || ['', ''];
              return (
                <div
                  key={r.id}
                  className="tr two hv"
                  role="link"
                  tabIndex={0}
                  onClick={() => navigate(`/approvals/${r.id}`)}
                  onKeyDown={(e) => e.key === 'Enter' && navigate(`/approvals/${r.id}`)}
                >
                  <span className="m">{dot(r.submittedAt)}</span>
                  <span className="ell">
                    <b>{r.title}</b>
                    <small>
                      {r.formName}
                      {r.summary ? ` · ${r.summary}` : ''}
                    </small>
                  </span>
                  <span className="m ell">
                    {r.status === 'IN_PROGRESS' && r.currentApprover
                      ? `${r.currentApprover.name} ${r.currentApprover.title || ''} 확인 중`
                      : (r.lineNames || []).map((n) => n.label).join(' › ')}
                  </span>
                  <span className={`r st ${tone}`}>{label}</span>
                </div>
              );
            })}
          </DtState>
        </div>
        <DtPager
          page={cur}
          pages={pages}
          total={shown.length}
          from={cur * SIZE + 1}
          to={cur * SIZE + view.length}
          onPage={setPage}
        />
      </main>
    </div>
  );
}
