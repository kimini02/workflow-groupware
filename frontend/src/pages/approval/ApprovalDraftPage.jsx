import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { approvalDocumentApi, approvalFormApi } from '@/api/approval';
import { leaveApi } from '@/api/leave';
import { userLookupApi } from '@/api/users';
import { useAuthStore } from '@/store/authStore';
import { useApprovalStore } from '@/store/approvalStore';
import { LEAVE_TYPE_OPTIONS, formatDays, hoursBetween, isHalfDay, leaveTitle, overtimeTitle } from '@/lib/approval';
import { shiftDate, todayLocal } from '@/lib/attendance';
import { getErrorMessage } from '@/lib/errors';
import { confirm } from '@/lib/confirm';
import { toast } from '@/lib/toast';
import { Button, EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import { fixProblem } from './draft/helpers';
import { approvalInboxApi } from '@/api/approval';
import { attendanceApi } from '@/api/attendance';
import { rangeFromTitle, eachDate } from '@/pages/home/homeData';
import '@/pages/design/ToneApprovalWrite.css';

const EMPTY_BODY = {
  LEAVE: { leaveType: 'ANNUAL', startDate: '', endDate: '', handoverUserId: '', reason: '' },
  OVERTIME: { overtimeDate: '', startTime: '18:00', endTime: '21:00', reason: '' },
  GENERAL: { content: '', amount: '' },
  ATTENDANCE_FIX: { workDate: '', clockIn: '', clockOut: '', reason: '' },
  FIELD_WORK: { workDate: '', startTime: '09:00', endTime: '18:00', place: '', reason: '' },
};

const initialBody = (formCode, searchParams) => {
  if (!EMPTY_BODY[formCode]) return null;
  // 캘린더·내 근태에서 날짜를 골라 들어오면 그 날짜로 채웁니다(?date=YYYY-MM-DD).
  const date = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.get('date') || '') ? searchParams.get('date') : '';
  if (formCode === 'ATTENDANCE_FIX') return { ...EMPTY_BODY.ATTENDANCE_FIX, workDate: date };
  if (formCode === 'LEAVE') return { ...EMPTY_BODY.LEAVE, startDate: date, endDate: date };
  if (formCode === 'OVERTIME') return { ...EMPTY_BODY.OVERTIME, overtimeDate: date };
  if (formCode === 'FIELD_WORK') return { ...EMPTY_BODY.FIELD_WORK, workDate: date };
  return { ...EMPTY_BODY[formCode] };
};

const nowTime = () => new Date().toTimeString().slice(0, 5);
/** 서버로 보낼 본문 (양식마다 다름, 명세 3.1) */
function toRequestBody(formCode, body) {
  if (formCode === 'LEAVE') {
    return {
      leaveType: body.leaveType,
      startDate: body.startDate,
      endDate: isHalfDay(body.leaveType) ? body.startDate : body.endDate,
      handoverUserId: body.handoverUserId ? Number(body.handoverUserId) : null,
      reason: body.reason.trim() || null,
    };
  }
  if (formCode === 'OVERTIME') {
    return {
      overtimeDate: body.overtimeDate,
      startTime: body.startTime,
      endTime: body.endTime,
      reason: body.reason.trim(),
    };
  }
  if (formCode === 'ATTENDANCE_FIX') {
    return {
      workDate: body.workDate,
      clockIn: body.clockIn || null,
      clockOut: body.clockOut || null,
      reason: body.reason.trim(),
    };
  }
  if (formCode === 'FIELD_WORK') {
    return {
      workDate: body.workDate,
      startTime: body.startTime,
      endTime: body.endTime,
      place: body.place.trim(),
      reason: body.reason.trim(),
    };
  }
  return { content: body.content.trim(), amount: body.amount === '' ? null : Number(body.amount) };
}

/** 문서 상세(임시 저장) → 입력 칸 값 */
function fromDocument(doc) {
  const b = doc.body || {};
  if (doc.form.code === 'LEAVE') {
    return {
      leaveType: b.leaveType,
      startDate: b.startDate || '',
      endDate: b.endDate || '',
      handoverUserId: b.handover?.id ? String(b.handover.id) : '',
      reason: b.reason || '',
    };
  }
  if (doc.form.code === 'OVERTIME') {
    return {
      overtimeDate: b.overtimeDate || '',
      startTime: (b.startTime || '').slice(0, 5),
      endTime: (b.endTime || '').slice(0, 5),
      reason: b.reason || '',
    };
  }
  if (doc.form.code === 'ATTENDANCE_FIX') {
    return {
      workDate: b.workDate || '',
      clockIn: (b.clockIn || '').slice(0, 5),
      clockOut: (b.clockOut || '').slice(0, 5),
      reason: b.reason || '',
    };
  }
  if (doc.form.code === 'FIELD_WORK') {
    return {
      workDate: b.workDate || '',
      startTime: (b.startTime || '').slice(0, 5),
      endTime: (b.endTime || '').slice(0, 5),
      place: b.place || '',
      reason: b.reason || '',
    };
  }
  return { content: b.content || '', amount: b.amount ?? '' };
}

function isComplete(formCode, title, body, fixRecord = null) {
  if (formCode === 'LEAVE') {
    // 서버가 사유를 필수로 받으므로 비어 있으면 상신 버튼을 열지 않습니다.
    if (!body.startDate || !body.reason.trim()) return false;
    return isHalfDay(body.leaveType) || (body.endDate && body.endDate >= body.startDate);
  }
  if (formCode === 'OVERTIME')
    return Boolean(
      body.overtimeDate && body.startTime && body.endTime && body.endTime > body.startTime && body.reason.trim(),
    );
  if (formCode === 'GENERAL') return Boolean(title.trim() && body.content.trim());
  if (formCode === 'FIELD_WORK')
    return Boolean(body.workDate && body.place.trim() && body.reason.trim() && body.endTime > body.startTime);
  if (formCode === 'ATTENDANCE_FIX') {
    return Boolean(
      body.workDate && (body.clockIn || body.clockOut) && body.reason.trim() && !fixProblem(body, fixRecord),
    );
  }
  return false;
}

/**
 * 근태 정정 입력을 지금 기록과 합쳐 본 문제 (M3 명세 5장)
 * - 출근 기록이 없는 날(결근·기록 없음)은 출근 시각이 꼭 있어야 함
 * - 합친 결과의 퇴근이 출근보다 늦어야 함 (비워 둔 칸은 지금 기록을 그대로 씀)
 */
export default function ApprovalDraftPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const me = useAuthStore((s) => s.user);
  const refreshCounts = useApprovalStore((s) => s.refresh);
  const draftParam = searchParams.get('draft');

  const [forms, setForms] = useState(null);
  const [people, setPeople] = useState([]);
  const [formCode, setFormCode] = useState(searchParams.get('form') || '');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState(() => initialBody(searchParams.get('form'), searchParams));
  const [customLine, setCustomLine] = useState(null);
  const [draftId, setDraftId] = useState(draftParam ? Number(draftParam) : null);
  const [fixRecord, setFixRecord] = useState(null); // 근태 정정: 고칠 날의 지금 기록
  const [loadError, setLoadError] = useState('');
  const [loadingDraft, setLoadingDraft] = useState(Boolean(draftParam));

  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState('');
  const [days, setDays] = useState(null);
  const [daysError, setDaysError] = useState('');
  const [balance, setBalance] = useState(null);
  const [busy, setBusy] = useState('');
  const [formError, setFormError] = useState('');

  const wantsField = searchParams.get('form') === 'FIELD_WORK';
  useEffect(() => {
    approvalFormApi
      .list(wantsField ? 'FIELD_WORK' : undefined)
      .then((list) => setForms(list.filter((f) => !f.custom)))
      .catch((err) => setLoadError(getErrorMessage(err)));
    userLookupApi
      .search({ size: 100 })
      .then(setPeople)
      .catch(() => {});
    leaveApi
      .balance(new Date().getFullYear())
      .then(setBalance)
      .catch(() => {});
  }, [wantsField]);

  // 임시 저장한 문서 이어서 쓰기
  useEffect(() => {
    if (!draftParam) return;
    let alive = true;
    approvalDocumentApi
      .get(draftParam)
      .then((doc) => {
        if (!alive) return;
        if (doc.status !== 'DRAFT' || doc.drafter?.id !== me?.id) {
          setLoadError('임시 저장 중인 내 문서만 이어서 쓸 수 있습니다.');
          return;
        }
        setFormCode(doc.form.code);
        setTitle(doc.title);
        setBody(fromDocument(doc));
        setDraftId(doc.id);
        // 직접 지정한 결재선이 있으면 그대로 (임시 저장 문서의 line은 기안자가 고른 사람만 들어 있음)
        const saved =
          doc.customLine ||
          (doc.line?.length
            ? [
                ...doc.line.map((l) => ({ userId: l.approver.id, lineKind: 'APPROVER', person: l.approver })),
                ...(doc.references || []).map((r) => ({ userId: r.id, lineKind: 'REFERENCE', person: r })),
              ]
            : null);
        setCustomLine(saved ? saved.map((l) => ({ ...l, person: l.person || null })) : null);
      })
      .catch((err) => alive && setLoadError(getErrorMessage(err)))
      .finally(() => alive && setLoadingDraft(false));
    return () => {
      alive = false;
    };
  }, [draftParam, me?.id]);

  // 근태 정정: 고칠 날의 지금 기록 (출근 기록이 없는 날은 출근 시각이 꼭 필요)
  const fixDate = formCode === 'ATTENDANCE_FIX' ? body?.workDate : '';
  useEffect(() => {
    if (!fixDate) {
      setFixRecord(null);
      return undefined;
    }
    let alive = true;
    attendanceApi
      .me(fixDate.slice(0, 7))
      .then((r) => alive && setFixRecord(r.days.find((d) => d.date === fixDate) || null))
      .catch(() => alive && setFixRecord(null));
    return () => {
      alive = false;
    };
  }, [fixDate]);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [teamDay, setTeamDay] = useState(null);
  useEffect(() => {
    approvalInboxApi
      .list({ box: 'mine', page: 0, size: 30 })
      .then((r) =>
        setPendingLeaves((r.content || []).filter((d) => d.formCode === 'LEAVE' && d.status === 'IN_PROGRESS')),
      )
      .catch(() => {});
  }, []);
  const teamDate = formCode === 'LEAVE' ? body?.startDate : '';
  useEffect(() => {
    if (!teamDate) {
      setTeamDay(null);
      return undefined;
    }
    let alive = true;
    leaveApi
      .teamDay(teamDate)
      .then((r) => alive && setTeamDay(r))
      .catch(() => alive && setTeamDay(null));
    return () => {
      alive = false;
    };
  }, [teamDate]);

  const form = forms?.find((f) => f.code === formCode) || null;
  const lineKey = JSON.stringify(customLine?.map(({ userId, lineKind }) => ({ userId, lineKind })) ?? null);

  // 결재선 미리보기
  useEffect(() => {
    if (!formCode) return undefined;
    let alive = true;
    const line = JSON.parse(lineKey);
    if (line && !line.some((l) => l.lineKind === 'APPROVER')) {
      setPreview({ rows: [], finalLine: [], references: [], error: null });
      return undefined;
    }
    approvalDocumentApi
      .previewLine(formCode, line)
      .then((p) => {
        if (alive) {
          setPreview(p);
          setPreviewError('');
        }
      })
      .catch((err) => {
        if (alive) {
          setPreview(null);
          setPreviewError(getErrorMessage(err));
        }
      });
    return () => {
      alive = false;
    };
  }, [formCode, lineKey]);

  // 휴가 일수 미리 계산
  const leaveKey =
    formCode === 'LEAVE' && body
      ? `${body.leaveType}|${body.startDate}|${isHalfDay(body.leaveType) ? body.startDate : body.endDate}`
      : '';
  useEffect(() => {
    const [leaveType, startDate, endDate] = leaveKey.split('|');
    if (!leaveKey || !startDate || !endDate || endDate < startDate) {
      setDays(null);
      setDaysError('');
      return undefined;
    }
    let alive = true;
    const id = setTimeout(() => {
      leaveApi
        .previewDays({ leaveType, startDate, endDate })
        .then((r) => {
          if (alive) {
            setDays(r);
            setDaysError(r.error || '');
          }
        })
        .catch((err) => {
          if (alive) {
            setDays(null);
            setDaysError(getErrorMessage(err));
          }
        });
    }, 250);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [leaveKey]);

  const chooseForm = (code) => {
    if (code === formCode || draftId) return;
    setFormCode(code);
    setBody(initialBody(code, searchParams));
    setTitle('');
    setCustomLine(null);
    setPreview(null);
    setFormError('');
  };

  const set = useCallback((key, value) => setBody((b) => ({ ...b, [key]: value })), []);

  const autoTitle =
    formCode === 'LEAVE'
      ? leaveTitle(body?.leaveType, body?.startDate, isHalfDay(body?.leaveType) ? body?.startDate : body?.endDate)
      : formCode === 'OVERTIME'
        ? overtimeTitle(body?.overtimeDate)
        : formCode === 'FIELD_WORK'
          ? `외근·출장${body?.workDate ? ` · ${Number(body.workDate.slice(5, 7))}/${Number(body.workDate.slice(8, 10))}` : ''}`
          : formCode === 'ATTENDANCE_FIX'
          ? `근태 정정${body?.workDate ? ` · ${Number(body.workDate.slice(5, 7))}/${Number(body.workDate.slice(8, 10))}` : ''}`
          : title;
  const complete = Boolean(form && body && isComplete(formCode, title, body, fixRecord));
  const lineReady = Boolean(
    preview && !preview.error && !previewError && (preview.finalLine?.length > 0 || (preview.rows || []).length > 0),
  );
  const canSubmit = complete && lineReady && !(formCode === 'LEAVE' && daysError);

  const payload = () => ({
    formCode,
    title: autoTitle.trim(),
    body: toRequestBody(formCode, body),
    line: customLine ? customLine.map(({ userId, lineKind }) => ({ userId, lineKind })) : null,
  });

  /** 임시 저장 (없으면 만들고, 있으면 고침) → 문서 id */
  const save = async () => {
    if (draftId) {
      await approvalDocumentApi.updateDraft(draftId, payload());
      return draftId;
    }
    const created = await approvalDocumentApi.createDraft(payload());
    setDraftId(created.id);
    setSearchParams({ draft: String(created.id) }, { replace: true });
    return created.id;
  };

  const onSaveDraft = async () => {
    setBusy('draft');
    setFormError('');
    try {
      await save();
      toast.success(`임시 보관함에 저장했습니다 (${nowTime()}). 결재함 › 임시 보관에서 이어서 쓸 수 있습니다.`);
      refreshCounts();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const onSubmit = async () => {
    setBusy('submit');
    setFormError('');
    try {
      const id = await save();
      const doc = await approvalDocumentApi.submit(id);
      const first = doc.line.find((l) => l.status === 'PENDING');
      toast.success(
        first
          ? `상신했습니다. ${doc.docNo} · ${first.approver.name} ${first.approver.title}에게 결재 요청 알림을 보냈습니다.`
          : `상신했습니다. ${doc.docNo} · 결재할 사람이 없어 바로 승인되었습니다.`,
      );
      refreshCounts();
      navigate(`/approvals/${id}`);
    } catch (err) {
      setFormError(getErrorMessage(err));
      refreshCounts();
    } finally {
      setBusy('');
    }
  };

  const onDelete = async () => {
    const ok = await confirm({
      title: '임시 저장한 문서를 지울까요?',
      description: '지운 문서는 되돌릴 수 없습니다.',
      confirmText: '삭제',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await approvalDocumentApi.removeDraft(draftId);
      toast.success('임시 저장한 문서를 지웠습니다.');
      refreshCounts();
      navigate('/approvals?box=drafts');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loadError) {
    return (
      <EmptyState
        title="기안 화면을 열 수 없습니다"
        description={loadError}
        action={
          <Button variant="secondary" onClick={() => navigate('/approvals')}>
            결재함으로
          </Button>
        }
      />
    );
  }
  if (!forms || loadingDraft) return <PageLoader />;

  const handoverOptions = people.filter((p) => p.id !== me?.id && p.departmentId === me?.department?.id);
  const WD = ['일', '월', '화', '수', '목', '금', '토'];
  const dotDay = (d) => {
    if (!d) return '';
    const w = WD[new Date(`${d}T00:00:00Z`).getUTCDay()];
    return `${d.slice(0, 4)}. ${d.slice(5, 7)}. ${d.slice(8, 10)} (${w})`;
  };
  const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
  const half = formCode === 'LEAVE' && isHalfDay(body?.leaveType);
  const typeLabel = LEAVE_TYPE_OPTIONS.find((o) => o.value === body?.leaveType)?.label || '';
  const SEG_LABEL = { ANNUAL: '연차', HALF_AM: '오전 반차', HALF_PM: '오후 반차', SICK: '병가', FAMILY: '경조' };
  const pendingDates = [];
  pendingLeaves.forEach((d) => {
    const r = rangeFromTitle(d.title, new Date().getFullYear());
    if (r) pendingDates.push(...eachDate(r.from, r.to));
  });
  pendingDates.sort();
  const pendingText = pendingDates.length
    ? pendingDates[0] === pendingDates.at(-1)
      ? md(pendingDates[0])
      : `${md(pendingDates[0])}–${Number(pendingDates.at(-1).slice(8, 10))}`
    : '';
  const reserved = balance?.reserved || 0;
  const remaining = balance ? balance.available + reserved : null;
  const thisDays = days?.days || 0;
  const after = remaining == null ? null : remaining - reserved - thisDays;
  const today = todayLocal();

  // 결재선: 미리보기 (기안자 → 결재자들)
  const finalLine = preview?.finalLine || [];
  const refs = preview?.references || [];
  const ruleText = finalLine.length
    ? `${form?.shortName === '휴가' ? '연차' : form?.shortName || ''} 규칙(${finalLine
        .map((p, i) => (i === finalLine.length - 1 && finalLine.length > 1 ? p.department || p.title : p.title))
        .join(' → ')})`
    : '';

  const FORM_ORDER = ['LEAVE', 'ATTENDANCE_FIX', 'OVERTIME', 'FIELD_WORK', 'GENERAL'];
  const orderedForms = [...forms].sort((a, b) => {
    const ia = FORM_ORDER.indexOf(a.code);
    const ib = FORM_ORDER.indexOf(b.code);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });

  const fieldRow = (label, node, opt) => (
    <div className="f7">
      <label>
        {label}
        {opt && <em>{opt}</em>}
      </label>
      <div>{node}</div>
    </div>
  );
  const input = (props) => <input className="in7" {...props} />;

  return (
    <div className="pg-ToneApprovalWrite pg-root">
      <main className="main">
        <div className="hd4" style={{ marginTop: '24px' }}>
          <h1>{draftId ? '결재 이어서 쓰기' : '결재 올리기'}</h1>
        </div>
        <div className="fp7">
          {orderedForms.map((f) => (
            <a
              key={f.code}
              href="#"
              className={f.code === formCode ? 'on' : undefined}
              style={draftId && f.code !== formCode ? { opacity: 0.45, pointerEvents: 'none' } : undefined}
              onClick={(e) => {
                e.preventDefault();
                chooseForm(f.code);
              }}
            >
              {f.name}
            </a>
          ))}
          <span className="fpn">근태·휴가에서 신청해도 이 화면이 열려요</span>
        </div>

        {formCode && !form && !draftId && <ComingSoon />}

        {form && body && (
          <div className="cols4">
            <article className="doc4">
              {formCode === 'LEAVE' && (
                <>
                  {fieldRow(
                    '휴가 종류',
                    <div className="seg7">
                      {LEAVE_TYPE_OPTIONS.map((t) => (
                        <span
                          key={t.value}
                          className={t.value === body.leaveType ? 'on' : undefined}
                          onClick={() => set('leaveType', t.value)}
                          style={{ cursor: 'pointer' }}
                        >
                          {SEG_LABEL[t.value] || t.label}
                        </span>
                      ))}
                    </div>,
                  )}
                  {fieldRow(
                    half ? '날짜' : '기간',
                    <div className="row7">
                      <label className="in7 dt7" style={{ position: 'relative' }}>
                        {body.startDate ? dotDay(body.startDate) : '날짜를 골라 주세요'}
                        <svg viewBox="0 0 24 24">
                          <rect x="4" y="5" width="16" height="15" rx="2" />
                          <path d="M4 10h16M9 3v4M15 3v4" />
                        </svg>
                        <input
                          type="date"
                          aria-label="시작일"
                          value={body.startDate}
                          onChange={(e) => set('startDate', e.target.value)}
                          style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                        />
                      </label>
                      {!half && (
                        <>
                          <span className="dy7">–</span>
                          <label className="in7 dt7" style={{ position: 'relative' }}>
                            {body.endDate ? dotDay(body.endDate) : '종료일'}
                            <svg viewBox="0 0 24 24">
                              <rect x="4" y="5" width="16" height="15" rx="2" />
                              <path d="M4 10h16M9 3v4M15 3v4" />
                            </svg>
                            <input
                              type="date"
                              aria-label="종료일"
                              min={body.startDate || undefined}
                              value={body.endDate}
                              onChange={(e) => set('endDate', e.target.value)}
                              style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                            />
                          </label>
                        </>
                      )}
                      {days && !daysError && (
                        <span className="dy7">
                          {typeLabel} · <b>{formatDays(days.days)}</b>
                        </span>
                      )}
                      {daysError && (
                        <span className="dy7" style={{ color: '#e03a3e' }}>
                          {daysError}
                        </span>
                      )}
                    </div>,
                  )}
                  {fieldRow(
                    '사유',
                    <textarea
                      className="in7 ta7"
                      value={body.reason}
                      onChange={(e) => set('reason', e.target.value)}
                    />,
                  )}
                  {fieldRow(
                    '업무 인수자',
                    <select
                      className="in7 sel7"
                      value={body.handoverUserId}
                      onChange={(e) => set('handoverUserId', e.target.value)}
                    >
                      <option value="">지정 안 함</option>
                      {handoverOptions.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>,
                    '선택',
                  )}
                  {teamDay && (
                    <section className="ctx4" style={{ marginTop: '28px' }}>
                      <h3>
                        {md(teamDay.date)}({WD[new Date(`${teamDay.date}T00:00:00Z`).getUTCDay()]}) 우리 팀
                      </h3>
                      <div className="ln7">
                        <span>휴가자</span>
                        <b>{teamDay.leavers.length ? teamDay.leavers.join(', ') : '없음'}</b>
                      </div>
                      <div className="ln7">
                        <span>내 업무 마감</span>
                        <b>{teamDay.myDeadlines.length ? teamDay.myDeadlines.map((t) => t.key).join(', ') : '없음'}</b>
                      </div>
                      <p className="nt7">승인된 휴가와 프로젝트 마감에서 가져왔어요.</p>
                    </section>
                  )}
                </>
              )}

              {formCode === 'ATTENDANCE_FIX' && (
                <>
                  {fieldRow(
                    '정정할 날짜',
                    <label className="in7 dt7" style={{ position: 'relative' }}>
                      {body.workDate ? dotDay(body.workDate) : '날짜를 골라 주세요'}
                      <svg viewBox="0 0 24 24">
                        <rect x="4" y="5" width="16" height="15" rx="2" />
                        <path d="M4 10h16M9 3v4M15 3v4" />
                      </svg>
                      <input
                        type="date"
                        aria-label="정정할 날짜"
                        min={shiftDate(today, -30)}
                        max={shiftDate(today, -1)}
                        value={body.workDate}
                        onChange={(e) => set('workDate', e.target.value)}
                        style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                      />
                    </label>,
                  )}
                  {fixRecord && (
                    <div className="f7">
                      <label>지금 기록</label>
                      <div className="dy7" style={{ paddingTop: 10 }}>
                        출근 <b>{(fixRecord.clockInAt || '').slice(11, 16) || '없음'}</b> · 퇴근{' '}
                        <b>{(fixRecord.clockOutAt || '').slice(11, 16) || '없음'}</b>
                      </div>
                    </div>
                  )}
                  {fieldRow(
                    '바른 출근',
                    input({
                      type: 'time',
                      value: body.clockIn,
                      onChange: (e) => set('clockIn', e.target.value),
                      style: { width: 160 },
                    }),
                    '선택',
                  )}
                  {fieldRow(
                    '바른 퇴근',
                    input({
                      type: 'time',
                      value: body.clockOut,
                      onChange: (e) => set('clockOut', e.target.value),
                      style: { width: 160 },
                    }),
                    '선택',
                  )}
                  {fieldRow(
                    '사유',
                    <textarea
                      className="in7 ta7"
                      value={body.reason}
                      onChange={(e) => set('reason', e.target.value)}
                    />,
                  )}
                </>
              )}

              {formCode === 'OVERTIME' && (
                <>
                  {fieldRow(
                    '근무일',
                    <label className="in7 dt7" style={{ position: 'relative' }}>
                      {body.overtimeDate ? dotDay(body.overtimeDate) : '날짜를 골라 주세요'}
                      <svg viewBox="0 0 24 24">
                        <rect x="4" y="5" width="16" height="15" rx="2" />
                        <path d="M4 10h16M9 3v4M15 3v4" />
                      </svg>
                      <input
                        type="date"
                        aria-label="근무일"
                        value={body.overtimeDate}
                        onChange={(e) => set('overtimeDate', e.target.value)}
                        style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                      />
                    </label>,
                  )}
                  {fieldRow(
                    '시간',
                    <div className="row7">
                      {input({
                        type: 'time',
                        value: body.startTime,
                        onChange: (e) => set('startTime', e.target.value),
                        style: { width: 130 },
                      })}
                      <span className="dy7">–</span>
                      {input({
                        type: 'time',
                        value: body.endTime,
                        onChange: (e) => set('endTime', e.target.value),
                        style: { width: 130 },
                      })}
                      {body.startTime && body.endTime && body.endTime > body.startTime && (
                        <span className="dy7">
                          <b>{hoursBetween(body.startTime, body.endTime)}</b>
                        </span>
                      )}
                    </div>,
                  )}
                  {fieldRow(
                    '업무 내용',
                    <textarea
                      className="in7 ta7"
                      value={body.reason}
                      onChange={(e) => set('reason', e.target.value)}
                    />,
                  )}
                </>
              )}

              {formCode === 'FIELD_WORK' && (
                <>
                  {fieldRow(
                    '날짜',
                    <label className="in7 dt7" style={{ position: 'relative' }}>
                      {body.workDate ? dotDay(body.workDate) : '날짜를 골라 주세요'}
                      <svg viewBox="0 0 24 24">
                        <rect x="4" y="5" width="16" height="15" rx="2" />
                        <path d="M4 10h16M9 3v4M15 3v4" />
                      </svg>
                      <input
                        type="date"
                        aria-label="날짜"
                        value={body.workDate}
                        onChange={(e) => set('workDate', e.target.value)}
                        style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
                      />
                    </label>,
                  )}
                  {fieldRow(
                    '시간',
                    <div className="row7">
                      {input({
                        type: 'time',
                        value: body.startTime,
                        onChange: (e) => set('startTime', e.target.value),
                        style: { width: 130 },
                      })}
                      <span className="dy7">–</span>
                      {input({
                        type: 'time',
                        value: body.endTime,
                        onChange: (e) => set('endTime', e.target.value),
                        style: { width: 130 },
                      })}
                    </div>,
                  )}
                  {fieldRow(
                    '장소',
                    input({
                      value: body.place,
                      onChange: (e) => set('place', e.target.value),
                      maxLength: 100,
                      placeholder: '예: 부산 고객사',
                      style: { width: '100%' },
                    }),
                  )}
                  {fieldRow(
                    '사유',
                    <textarea className="in7 ta7" value={body.reason} onChange={(e) => set('reason', e.target.value)} />,
                  )}
                </>
              )}

              {formCode === 'GENERAL' && (
                <>
                  {fieldRow(
                    '제목',
                    input({
                      value: title,
                      onChange: (e) => setTitle(e.target.value),
                      maxLength: 200,
                      style: { width: '100%' },
                    }),
                  )}
                  {fieldRow(
                    '금액',
                    input({
                      type: 'number',
                      min: 0,
                      step: 1000,
                      value: body.amount,
                      onChange: (e) => set('amount', e.target.value),
                      style: { width: 220 },
                    }),
                    '선택',
                  )}
                  {fieldRow(
                    '내용',
                    <textarea
                      className="in7 ta7"
                      style={{ height: 140 }}
                      value={body.content}
                      onChange={(e) => set('content', e.target.value)}
                    />,
                  )}
                </>
              )}

              {formError && (
                <p role="alert" className="nt7" style={{ color: '#e03a3e', fontSize: 13 }}>
                  {formError}
                </p>
              )}
            </article>

            <aside className="side4">
              {formCode === 'LEAVE' && (
                <div className="lv7">
                  <h3>내 연차</h3>
                  <div className="ln7">
                    <span>남은 연차</span>
                    <b>{formatDays(remaining)}</b>
                  </div>
                  {reserved > 0 && (
                    <div className="ln7">
                      <span>승인 기다리는 것 {pendingText && <small>{pendingText}</small>}</span>
                      <b>− {formatDays(reserved)}</b>
                    </div>
                  )}
                  <div className="ln7">
                    <span>이 신청</span>
                    <b>{days ? `− ${formatDays(thisDays)}` : '-'}</b>
                  </div>
                  <div className="ln7 tot">
                    <span>모두 승인되면</span>
                    <b style={after != null && after < 0 ? { color: '#e03a3e' } : undefined}>
                      {after != null && days ? formatDays(after) : '-'}
                    </b>
                  </div>
                </div>
              )}
              <h3 className="lh7" style={formCode === 'LEAVE' ? undefined : { marginTop: 0 }}>
                결재선
              </h3>
              <div className="st4 dn">
                <i>1</i>
                <div>
                  <b>{me?.name}</b> {me?.position} · 기안 <em>나</em>
                </div>
              </div>
              {previewError && <div className="ref4">{previewError}</div>}
              {finalLine.map((p, i) => (
                <div key={p.id} className="st4">
                  <i>{i + 2}</i>
                  <div>
                    <b>{p.name}</b>{' '}
                    {i === finalLine.length - 1 && finalLine.length > 1 ? p.department || p.title : p.title} · 결재
                  </div>
                </div>
              ))}
              <div className="ref4">
                {ruleText ? `${ruleText}으로 자동 지정` : customLine ? '직접 지정한 결재선' : '결재선을 불러오는 중'}
                {refs.length ? ` · 참조 ${refs.map((r) => r.name).join(', ')}` : ' · 참조 없음'}
              </div>
              <div className="bt7">
                <button type="button" disabled={Boolean(busy) || !complete} onClick={onSaveDraft}>
                  {busy === 'draft' ? '저장 중…' : '임시 저장'}
                </button>
                <button
                  type="button"
                  className="pr"
                  disabled={Boolean(busy) || !canSubmit}
                  onClick={onSubmit}
                  data-demo="draft-submit"
                >
                  {busy === 'submit' ? '올리는 중…' : '결재 올리기'}
                </button>
              </div>
              {draftId && (
                <p className="nt7" style={{ textAlign: 'center', marginTop: 12 }}>
                  <a
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      onDelete();
                    }}
                    style={{ color: '#8b95a1' }}
                  >
                    임시 저장 삭제
                  </a>
                </p>
              )}
            </aside>
          </div>
        )}
        {!form && (
          <p className="nt7" style={{ marginTop: 24 }}>
            위에서 올릴 양식을 골라 주세요.
          </p>
        )}
      </main>
    </div>
  );
}
