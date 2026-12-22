import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { approvalInboxApi } from '@/api/approval';
import { INBOX_BOXES } from '@/lib/approval';
import { getErrorMessage } from '@/lib/errors';
import { DtEmpty, DtError, DtSkeleton } from '@/components/detail/Dt';
import LineTrail from './LineTrail';
import '@/pages/design/ToneApprovalInbox.css';

const TITLES = {
  todo: '결재할 문서',
  'in-progress': '진행 중인 문서',
  done: '완료한 문서',
  reference: '참조 문서',
  mine: '올린 문서',
  drafts: '임시 저장',
};
const STATUS = { IN_PROGRESS: '진행 중', APPROVED: '승인', REJECTED: '반려', WITHDRAWN: '회수', DRAFT: '임시 저장' };
const EMPTY = {
  todo: '지금 결재할 문서가 없어요.',
  'in-progress': '내가 승인한 뒤 진행 중인 문서가 없어요.',
  done: '결재가 끝난 문서가 없어요.',
  reference: '참조로 받은 문서가 없어요.',
  mine: '올린 문서가 없어요.',
  drafts: '임시 저장한 문서가 없어요.',
};
const CATEGORY = { LEAVE: '휴가', ATTENDANCE_FIX: '근태', OVERTIME: '근태', FIELD_WORK: '근태', GENERAL: '품의' };
const SHORT = { LEAVE: '연차', ATTENDANCE_FIX: '정정', OVERTIME: '연장', FIELD_WORK: '외근', GENERAL: '품의' };
const category = (r) => CATEGORY[r.formCode] || r.formName;
const dotDate = (v) => (v ? `${v.slice(5, 7)}.${v.slice(8, 10)}` : '');
const dayOf = (v) => v.slice(0, 10);

function waitText(row, today) {
  if (!row.submittedAt) return { text: '', late: false };
  const days = Math.round(
    (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${dayOf(row.submittedAt)}T00:00:00Z`)) / 86400000,
  );
  return { text: days <= 0 ? '오늘' : `${days}일째`, late: days >= 3 };
}

function InboxScreen({ box }) {
  const [rows, setRows] = useState(null);
  const [recent, setRecent] = useState([]);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [reload, setReload] = useState(0);
  const today = useMemo(() => new Date().toLocaleDateString('sv-SE'), []);

  useEffect(() => {
    setRows(null);
    setError('');
    setTab('all');
    approvalInboxApi
      .list({ box, page: 0, size: 50 })
      .then((r) => setRows(r.content || []))
      .catch((err) => setError(getErrorMessage(err) || '오류'));
    if (box === 'todo')
      approvalInboxApi
        .list({ box: 'done', page: 0, size: 30 })
        .then((r) =>
          setRecent(
            (r.content || [])
              .slice()
              .sort((a, b) => (b.myActionAt || b.updatedAt || '').localeCompare(a.myActionAt || a.updatedAt || ''))
              .slice(0, 3),
          ),
        )
        .catch(() => {});
  }, [box, reload]);

  const waiting = box === 'todo';
  const sorted = (rows || [])
    .slice()
    .sort((a, b) =>
      waiting
        ? (a.submittedAt || '').localeCompare(b.submittedAt || '')
        : (b.submittedAt || b.updatedAt || '').localeCompare(a.submittedAt || a.updatedAt || ''),
    );
  const cats = [...new Set(sorted.map(category))];
  const shown = sorted
    .filter((r) => tab === 'all' || category(r) === tab)
    .filter((r) => !q.trim() || r.title.includes(q.trim()) || r.drafter.name.includes(q.trim()));

  return (
    <div className="pg-ToneApprovalInbox pg-root">
      <main className="main">
        <div className="crumb3">전자결재 › 결재함</div>
        <div className="tt">
          <h1>
            {TITLES[box]}
            <span>{rows ? `${rows.length}건` : ''}</span>
          </h1>
          <label className="sch">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="제목, 올린 사람으로 찾기"
              style={{
                border: 0,
                outline: 0,
                background: 'transparent',
                font: 'inherit',
                color: 'inherit',
                flex: 1,
                minWidth: 0,
              }}
            />
          </label>
        </div>
        <div className="tabs">
          <span
            className={tab === 'all' ? 'on' : undefined}
            onClick={() => setTab('all')}
            style={{ cursor: 'pointer' }}
          >
            전체 {(rows || []).length}
          </span>
          {cats.map((c) => (
            <span
              key={c}
              className={tab === c ? 'on' : undefined}
              onClick={() => setTab(c)}
              style={{ cursor: 'pointer' }}
            >
              {c} {sorted.filter((r) => category(r) === c).length}
            </span>
          ))}
        </div>
        <div className="tb3">
          <div className="tr3 th3">
            <span>양식</span>
            <span>제목</span>
            <span>결재선</span>
            <span>올린 사람</span>
            <span>올린 날</span>
            <span className="r3">{waiting ? '기다림' : '상태'}</span>
          </div>
          {error && <DtError onRetry={() => setReload((n) => n + 1)} />}
          {!error && !rows && <DtSkeleton rows={5} />}
          {!error && rows && shown.length === 0 && (
            <DtEmpty
              text={q || tab !== 'all' ? '조건에 맞는 문서가 없어요' : EMPTY[box]}
              action={
                box === 'mine' || box === 'drafts' ? (
                  <Link
                    className="dt-btn p"
                    to="/approvals/new"
                    style={{ display: 'inline-flex', alignItems: 'center' }}
                  >
                    결재 올리기
                  </Link>
                ) : null
              }
            />
          )}
          {shown.map((r) => {
            const w = waiting ? waitText(r, today) : {};
            return (
              <Link
                key={r.id}
                className="tr3"
                to={r.status === 'DRAFT' ? `/approvals/new?draft=${r.id}` : `/approvals/${r.id}`}
              >
                <span className="k3">{SHORT[r.formCode] || r.formName}</span>
                <span className="t3">
                  <b>{r.title}</b>
                  {r.summary && <small>{r.summary}</small>}
                </span>
                <LineTrail line={r.lineNames} />
                <span className="w3">{r.drafter.name}</span>
                <span className="d3">{dotDate(r.submittedAt || r.updatedAt)}</span>
                {waiting ? (
                  <span className={`wt3${w.late ? ' late3' : ''}`}>{w.text}</span>
                ) : (
                  <span className={`wt3${r.status === 'REJECTED' ? ' late3' : ''}`}>
                    {STATUS[r.status] || r.status}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
        {box === 'todo' && shown.length > 0 && (
          <p className="hint3">오래 기다린 순서예요. 문서를 열어 내용을 확인한 뒤 승인하거나 반려해요.</p>
        )}
        {box === 'todo' && recent.length > 0 && (
          <>
            <h3 className="h3b">
              최근에 처리한 문서 <Link to="/approvals?box=done">완료 전체 ›</Link>
            </h3>
            <div className="tb3 dn3">
              {recent.map((r) => (
                <Link key={r.id} className="tr3" to={`/approvals/${r.id}`}>
                  <span className="k3">{SHORT[r.formCode] || r.formName}</span>
                  <span className="t3">
                    <b>{r.title}</b>
                  </span>
                  <LineTrail line={r.lineNames} />
                  <span className="w3">{r.drafter.name}</span>
                  <span className="d3">{dotDate(r.submittedAt)}</span>
                  <span className={`r3 st3${r.status === 'REJECTED' ? ' rj' : ''}`}>
                    {r.status === 'REJECTED' ? '반려' : '승인'}
                  </span>
                </Link>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function ApprovalInboxPage() {
  const [searchParams] = useSearchParams();
  const param = searchParams.get('box');
  const box = INBOX_BOXES.some((b) => b.key === param) ? param : 'todo';
  return <InboxScreen box={box} />;
}
