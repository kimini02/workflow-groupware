import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { approvalDocumentApi } from '@/api/approval';
import { useApprovalStore } from '@/store/approvalStore';
import { useAuthStore } from '@/store/authStore';
import { LEAVE_TYPE_NAMES, formatAmount, formatDays, hoursBetween } from '@/lib/approval';
import { getErrorCode, getErrorMessage } from '@/lib/errors';
import { confirm } from '@/lib/confirm';
import { toast } from '@/lib/toast';
import { Button, EmptyState, PageLoader } from '@/components/ui';
import '@/pages/design/ToneApprovalMine.css';
import '@/pages/design/ToneApprovalDoc.css';

const WD = ['일', '월', '화', '수', '목', '금', '토'];
const dow = (d) => WD[new Date(`${d}T00:00:00Z`).getUTCDay()];
const longDay = (d) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일(${dow(d)})`;
const fullDay = (d) => `${d.slice(0, 4)}년 ${longDay(d)}`;
const shortDay = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}(${dow(d)})`;
const dotTime = (v) => (v ? `${v.slice(5, 7)}.${v.slice(8, 10)} ${v.slice(11, 16)}` : '');
const dayCount = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
const minText = (m) => `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}`;
const hm = (v) => (v || '').slice(0, 5);
const mins = (v) => Number(v.slice(0, 2)) * 60 + Number(v.slice(3, 5));
const HISTORY_LABEL = { SUBMIT: '올림', APPROVE: '승인', REJECT: '반려', WITHDRAW: '회수', AUTO_APPROVE: '자동 승인' };
const STATUS_TEXT = { APPROVED: '승인 완료', REJECTED: '반려됨', WITHDRAWN: '회수함', DRAFT: '임시 저장' };

/** 양식별 내용 칸 + 판단 도움 (시안 ⑦-2c·2d·2e) */
function DocBody({ doc }) {
  const b = doc.body || {};
  const c = doc.context || {};
  const code = doc.form.code;
  if (code === 'LEAVE') {
    const days = b.usedDays;
    return (
      <>
        <dl className="kv6">
          <dt>휴가 종류</dt>
          <dd>{LEAVE_TYPE_NAMES[b.leaveType] || b.leaveType}</dd>
          <dt>기간</dt>
          <dd>
            {b.startDate === b.endDate ? fullDay(b.startDate) : `${fullDay(b.startDate)} – ${longDay(b.endDate)}`} ·{' '}
            <b>{formatDays(days)}</b>
          </dd>
          <dt>사유</dt>
          <dd>{b.reason || '-'}</dd>
          <dt>업무 인수자</dt>
          <dd>
            {b.handover ? b.handover.name : '지정 안 함'}
            {c.handoverNote && <span className="sub6"> {c.handoverNote}</span>}
          </dd>
          {c.balance && (
            <>
              <dt>남은 연차</dt>
              <dd>
                {formatDays(c.balance.current)} <span className="arr4">→</span>{' '}
                {doc.status === 'APPROVED' ? '승인됨' : doc.myActions.canApprove ? '승인하면' : '승인되면'}{' '}
                <b>{formatDays(c.balance.after)}</b>
              </dd>
            </>
          )}
        </dl>
        {c.team?.length > 0 && (
          <section className="ctx4">
            <h3>이 기간 우리 팀</h3>
            <div className="wk4">
              {c.team.map((t) => (
                <div key={t.date}>
                  <small>{t.label}</small>
                  <b>{t.leavers.length ? `휴가 ${t.leavers.join('·')}` : '휴가자 없음'}</b>
                  {t.note && <span>{t.note}</span>}
                </div>
              ))}
            </div>
            <p className="nt4">승인된 휴가와 프로젝트 마감에서 가져왔어요.</p>
          </section>
        )}
      </>
    );
  }
  if (code === 'ATTENDANCE_FIX') {
    const before = b.before || {};
    const inAfter = b.clockIn ? hm(b.clockIn) : before.clockIn;
    const outAfter = b.clockOut ? hm(b.clockOut) : before.clockOut;
    const worked = inAfter && outAfter ? mins(outAfter) - mins(inAfter) - 60 : null;
    return (
      <>
        <dl className="kv6">
          <dt>근무일</dt>
          <dd>{shortDay(b.workDate)}</dd>
          <dt>출근</dt>
          <dd>{inAfter || '기록 없음'}</dd>
          <dt>퇴근</dt>
          <dd>{outAfter || '기록 없음'}</dd>
          <dt>사유</dt>
          <dd>{b.reason || '-'}</dd>
        </dl>
        <section className="ctx4">
          <div className="hl">판단 도움 · 원래 기록과 바뀌는 것</div>
          <div className="cmp">
            <div className="h">
              <span />
              <span>원래</span>
              <span>고친 뒤</span>
            </div>
            <div>
              <span>출근</span>
              <span>{before.clockIn || '기록 없음'}</span>
              <span>{inAfter || '기록 없음'}</span>
            </div>
            <div className="ch">
              <span>퇴근</span>
              <span className={before.clockOut ? undefined : 'r'}>{before.clockOut || '기록 없음'}</span>
              <span>
                <b>{outAfter || '기록 없음'}</b>
              </span>
            </div>
            <div className="ch">
              <span>근무 시간</span>
              <span>—</span>
              <span>
                <b>{worked != null ? minText(worked) : '—'}</b>
              </span>
            </div>
          </div>
        </section>
      </>
    );
  }
  if (code === 'OVERTIME') {
    const w = c.week;
    const total = w ? w.workedMinutes + w.requestMinutes : 0;
    return (
      <>
        <dl className="kv6">
          <dt>날짜</dt>
          <dd>{shortDay(b.overtimeDate)}</dd>
          <dt>시간</dt>
          <dd>
            {hm(b.startTime)} – {hm(b.endTime)} · <b>{hoursBetween(b.startTime, b.endTime) || ''}</b>
          </dd>
          <dt>사유</dt>
          <dd>{b.reason || '-'}</dd>
        </dl>
        {w && w.workedMinutes > 0 && (
          <section className="ctx4 wkh">
            <div className="hl">판단 도움 · 그 주 근무 시간 ({w.rangeLabel})</div>
            <div className="bar">
              <i style={{ width: `${(w.workedMinutes / w.limitMinutes) * 100}%` }} />
              <em
                style={{
                  left: `${(w.workedMinutes / w.limitMinutes) * 100}%`,
                  width: `${(w.requestMinutes / w.limitMinutes) * 100}%`,
                }}
              />
            </div>
            <div className="lg">
              <span>
                <b>{minText(w.workedMinutes)}</b> 일함
              </span>
              <span>+ 이 신청 {minText(w.requestMinutes)}</span>
            </div>
            <p>
              승인하면 {minText(total)} · 주 52시간까지 {minText(w.limitMinutes - total)} 남아요
            </p>
          </section>
        )}
      </>
    );
  }
  if (code === 'FIELD_WORK') {
    return (
      <dl className="kv6">
        <dt>날짜</dt>
        <dd>{shortDay(b.workDate)}</dd>
        <dt>시간</dt>
        <dd>
          {hm(b.startTime)} – {hm(b.endTime)}
        </dd>
        <dt>장소</dt>
        <dd>{b.place}</dd>
        <dt>사유</dt>
        <dd>{b.reason || '-'}</dd>
      </dl>
    );
  }
  return (
    <>
      <dl className="kv6">
        {b.amount != null && (
          <>
            <dt>금액</dt>
            <dd>
              <b>{formatAmount(b.amount)}</b>
            </dd>
          </>
        )}
        <dt>내용</dt>
        <dd>{b.content || '-'}</dd>
      </dl>
      <section className="ctx4">
        <div className="hl">판단 도움 · 같이 볼 것</div>
        <div className="att">
          <span>견적서.pdf</span>
          <em>첨부는 향후 기능</em>
        </div>
        <p className="nt">금액에 따라 결재선이 늘어나는 규칙은 회사 설정에서 정해요.</p>
      </section>
    </>
  );
}

export default function ApprovalDocumentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const me = useAuthStore((s) => s.user);
  const refreshCounts = useApprovalStore((s) => s.refresh);
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState('');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setDoc(await approvalDocumentApi.get(id));
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [id]);

  useEffect(() => {
    setDoc(null);
    setComment('');
    load();
  }, [load]);

  const afterAction = (updated, message) => {
    setDoc(updated);
    setComment('');
    toast.success(message);
    refreshCounts();
  };
  const onActionError = async (err) => {
    toast.error(getErrorMessage(err));
    if (getErrorCode(err) === 'DOCUMENT_STATE_CONFLICT') {
      await load();
      refreshCounts();
    }
  };

  const approve = async () => {
    setBusy(true);
    try {
      const next = doc.line.find((l) => l.status === 'WAITING');
      const updated = await approvalDocumentApi.approve(doc.id, comment.trim() || undefined);
      afterAction(
        updated,
        updated.status === 'APPROVED'
          ? '최종 승인했습니다. 기안자에게 알림을 보냈습니다.'
          : `승인했습니다. 다음 결재자 ${next?.approver.name} ${next?.approver.title}에게 결재 요청 알림을 보냈습니다.`,
      );
    } catch (err) {
      await onActionError(err);
    } finally {
      setBusy(false);
    }
  };
  const reject = async () => {
    if (!comment.trim()) {
      toast.error('반려할 때는 이유를 적어 주세요.');
      return;
    }
    setBusy(true);
    try {
      afterAction(
        await approvalDocumentApi.reject(doc.id, comment.trim()),
        `반려했습니다. 기안자 ${doc.drafter.name}님에게 반려 사유와 함께 알림을 보냈습니다.`,
      );
    } catch (err) {
      await onActionError(err);
    } finally {
      setBusy(false);
    }
  };
  const withdraw = async () => {
    const ok = await confirm({
      title: '이 문서를 회수할까요?',
      description:
        '아무도 결재하지 않은 동안만 회수할 수 있습니다. 회수하면 결재자의 결재함에서 빠지고, 예약한 연차는 돌려받습니다.',
      confirmText: '회수',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      afterAction(await approvalDocumentApi.withdraw(doc.id), '문서를 회수했습니다.');
    } catch (err) {
      toast.error(getErrorMessage(err));
      load();
    }
  };
  const resubmit = async () => {
    try {
      const copy = await approvalDocumentApi.resubmit(doc.id);
      toast.success('내용을 복사한 새 문서를 만들었습니다. 고쳐서 다시 올려 주세요.');
      navigate(`/approvals/new?draft=${copy.id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (error)
    return (
      <EmptyState
        title="문서를 열 수 없습니다"
        description={error}
        action={
          <Button variant="secondary" onClick={() => navigate('/approvals')}>
            결재함으로
          </Button>
        }
      />
    );
  if (!doc) return <PageLoader />;

  const { myActions } = doc;
  const isMine = doc.drafter.id === me?.id;
  const pending = doc.line.find((l) => l.status === 'PENDING');
  const today = new Date().toLocaleDateString('sv-SE');
  const waitDays = doc.submittedAt ? dayCount(doc.submittedAt.slice(0, 10), today) : 0;
  const waitText = waitDays <= 0 ? '오늘 올라왔어요' : `${waitDays}일째`;
  const approvers = doc.line.filter((l) => l.status !== 'SKIPPED');
  const lastIdx = approvers.length - 1;
  const submitted = doc.history.find((h) => h.action === 'SUBMIT');
  const statusText = myActions.canApprove
    ? `내 차례 · ${waitText} 기다림`
    : doc.status === 'IN_PROGRESS' && pending
      ? `진행 중 · ${pending.approver.name} ${pending.approver.title} 확인 중`
      : STATUS_TEXT[doc.status] || '';
  const back = isMine ? ['올린 문서', '/approvals?box=mine'] : ['결재할 문서', '/approvals'];

  return (
    <div className={`pg-ToneApprovalMine pg-ToneApprovalDoc pg-root`}>
      <main className="main">
        <Link className="bk4" to={back[1]}>
          ‹ {back[0]}
        </Link>
        <div className="hd4">
          <span className="fm4">{doc.form.name}</span>
          <h1>{doc.title}</h1>
          <span className="stt4">{statusText}</span>
        </div>
        <div className="mt4">
          {doc.drafter.name} {doc.drafter.title} · {doc.drafter.department}
          {doc.submittedAt && ` · ${longDay(doc.submittedAt.slice(0, 10))} ${doc.submittedAt.slice(11, 16)} 올림`}
        </div>
        <div className="cols4">
          <article className="doc4">
            <DocBody doc={doc} />
            <section className="his4">
              <h3>기록</h3>
              {doc.history
                .filter((h) => h.action !== 'LINE_GENERATED')
                .map((h, i) => (
                  <div key={i}>
                    <span>{dotTime(h.at)}</span>
                    {h.actor ? `${h.actor.name} ` : ''}
                    {HISTORY_LABEL[h.action] || h.action}
                    {h.comment ? ` · ${h.comment}` : ''}
                  </div>
                ))}
              {doc.context?.lineRule && submitted && (
                <div>
                  <span>{dotTime(submitted.at)}</span>결재선 자동 지정 · {doc.context.lineRule}
                </div>
              )}
            </section>
          </article>
          <aside className="side4">
            {myActions.canApprove ? (
              <div className="dec4">
                <h3>결재</h3>
                <div className="cm4" style={{ position: 'relative' }}>
                  {!comment && (
                    <>
                      의견 (선택)
                      <br />
                      <span>반려할 때는 이유를 적어 주세요</span>
                    </>
                  )}
                  <textarea
                    aria-label="의견"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      padding: '10px 12px',
                      background: 'transparent',
                      border: 0,
                      color: '#191f28',
                      fontSize: 13,
                    }}
                  />
                </div>
                <div className="bt4">
                  <button type="button" className="rj4" disabled={busy} onClick={reject} data-demo="reject">
                    반려
                  </button>
                  <button type="button" className="ok4" disabled={busy} onClick={approve} data-demo="approve">
                    승인
                  </button>
                </div>
              </div>
            ) : myActions.canWithdraw ? (
              <div className="dec4 my4">
                <h3>지금 상태</h3>
                <p className="now4">
                  <b>
                    {pending?.approver.name} {pending?.approver.title}
                  </b>
                  이 확인하고 있어요.
                  <span>
                    {doc.submittedAt &&
                      `${Number(doc.submittedAt.slice(5, 7))}월 ${Number(doc.submittedAt.slice(8, 10))}일에 올렸고 ${waitDays}일째예요.`}
                  </span>
                </p>
                <button type="button" className="wd4" onClick={withdraw}>
                  회수하기
                </button>
                <p className="wdn">
                  아직 아무도 승인하지 않아서 회수할 수 있어요. 회수하면 {pending?.approver.name}{' '}
                  {pending?.approver.title}에게 알림이 가고, 임시 저장으로 돌아와요.
                </p>
              </div>
            ) : myActions.canResubmit ? (
              <div className="dec4 my4">
                <h3>지금 상태</h3>
                <p className="now4">
                  <b>{STATUS_TEXT[doc.status]}</b>
                  <span>내용을 고쳐서 다시 올릴 수 있어요.</span>
                </p>
                <button type="button" className="wd4" onClick={resubmit}>
                  고쳐서 다시 올리기
                </button>
              </div>
            ) : null}
            <div className="ln4">
              <h3>결재선</h3>
              <div className="st4 dn">
                <i>✓</i>
                <div>
                  <b>{doc.drafter.name}</b> {doc.drafter.title} · 기안{isMine && <em>나</em>}
                  <small>{doc.submittedAt ? `${dotTime(doc.submittedAt)} 올림` : '작성 중'}</small>
                </div>
              </div>
              {doc.line.map((l) => {
                const mineTurn = l.approver.id === me?.id;
                const done = l.status === 'APPROVED';
                const now = l.status === 'PENDING';
                const rejected = l.status === 'REJECTED';
                const n = approvers.indexOf(l) + 2;
                const last = approvers.indexOf(l) === lastIdx;
                return (
                  <div key={l.order} className={`st4${done ? ' dn' : now ? ' now' : ''}`}>
                    <i>{done ? '✓' : rejected ? '✕' : n}</i>
                    <div>
                      <b>{l.approver.name}</b>{' '}
                      {last && approvers.length > 1 ? l.approver.department || l.approver.title : l.approver.title} ·
                      결재
                      {mineTurn && <em>나</em>}
                      <small style={now && waitDays >= 3 ? { color: '#e03a3e' } : undefined}>
                        {done
                          ? `${dotTime(l.actedAt)} 승인`
                          : rejected
                            ? `${dotTime(l.actedAt)} 반려`
                            : now
                              ? isMine
                                ? `확인 중 · ${waitText}`
                                : `${waitText} 기다림`
                              : isMine
                                ? `${approvers[approvers.indexOf(l) - 1]?.approver.title || ''} 승인 뒤`.trim()
                                : '내 다음 차례'}
                      </small>
                    </div>
                  </div>
                );
              })}
              <div className="ref4">
                {doc.references.length ? `참조 ${doc.references.map((r) => r.name).join(', ')}` : '참조 없음'}
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
