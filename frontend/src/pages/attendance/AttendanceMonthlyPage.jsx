import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { attendanceApi } from '@/api/attendance';
import { saveBlob } from '@/lib/download';
import { collectSubtreeIds, flattenTree } from '@/lib/orgTree';
import { departmentApi } from '@/api/org';
import { useAuthStore } from '@/store/authStore';
import { MENU } from '@/lib/permissions';
import {
  CELL_META,
  LEGEND_CODES,
  WEEKDAY_SHORT,
  monthLabel,
  shiftDate,
  shiftMonth,
  thisMonth,
  timeOf,
  todayLocal,
} from '@/lib/attendance';
import { formatDateTime, formatDay } from '@/lib/approval';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { DtModal, DtState } from '@/components/detail/Dt';

/** 칸 상세: 그날 기록과 판정 근거 (명세 3.2) */
function CellDetail({ target, onClose }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!target) return undefined;
    let alive = true;
    setDetail(null);
    setError('');
    attendanceApi
      .record(target.user.id, target.date)
      .then((d) => alive && setDetail(d))
      .catch((err) => alive && setError(getErrorMessage(err)));
    return () => {
      alive = false;
    };
  }, [target]);

  if (!target) return null;
  const meta = CELL_META[detail?.code || target.code] || CELL_META.NONE;
  return (
    <DtModal
      title={`${target.user.name} · ${formatDay(target.date)}`}
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose}>
          닫기
        </button>
      }
    >
      <p style={{ marginTop: 0, marginBottom: 10 }}>{meta.label || '기록 없음'}</p>
      {error ? (
        <p style={{ color: '#e03a3e' }}>불러오지 못했어요</p>
      ) : !detail ? (
        <div className="dt-sk">
          <div />
          <div />
          <div />
        </div>
      ) : (
        <dl className="dl">
          {[
            ['출근', timeOf(detail.clockInAt) || '-'],
            ['퇴근', timeOf(detail.clockOutAt) || '-'],
            [
              '기준 근무시간',
              `${detail.schedule.startTime} ~ ${detail.schedule.endTime} · 유예 ${detail.schedule.lateGraceMin}분 (반차 경계 ${detail.schedule.halfBoundary})`,
            ],
            [
              '연결 문서',
              detail.leaveDocument || detail.fixDocument ? (
                <span>
                  {detail.leaveDocument && (
                    <Link to={`/approvals/${detail.leaveDocument.id}`} style={{ color: '#1d4f98', marginRight: 10 }}>
                      휴가 {detail.leaveDocument.docNo}
                    </Link>
                  )}
                  {detail.fixDocument && (
                    <Link to={`/approvals/${detail.fixDocument.id}`} style={{ color: '#1d4f98' }}>
                      정정 {detail.fixDocument.docNo}
                    </Link>
                  )}
                </span>
              ) : (
                '없음'
              ),
            ],
            ['판정 근거', detail.reason],
            ['판정 시각', detail.judgedAt ? formatDateTime(detail.judgedAt) : '-'],
          ].map(([label, value]) => (
            <Row key={label} label={label} value={value} />
          ))}
        </dl>
      )}
    </DtModal>
  );
}

function Row({ label, value }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </>
  );
}

export default function AttendanceMonthlyPage() {
  const can = useAuthStore((s) => s.can);
  const scope = useAuthStore((s) => s.scopeOf(MENU.ATTENDANCE_MONTHLY));
  const myDepartmentId = useAuthStore((s) => s.user?.department?.id);
  const canRejudge = can(MENU.ATTENDANCE_MONTHLY, 'U') && scope === 'ALL';

  const [month, setMonth] = useState(thisMonth());
  const [departmentId, setDepartmentId] = useState('');
  const [includeSub, setIncludeSub] = useState(true);
  const [tree, setTree] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [rejudgeOpen, setRejudgeOpen] = useState(false);
  const [rejudgeDate, setRejudgeDate] = useState(shiftDate(todayLocal(), -1));
  const [busy, setBusy] = useState('');

  useEffect(() => {
    departmentApi
      .tree()
      .then(setTree)
      .catch(() => {});
  }, []);

  const departments = useMemo(() => flattenTree(tree), [tree]);
  // 내 데이터 범위 안의 부서만 고를 수 있음 (범위 밖은 서버가 403)
  const filterDepartments = useMemo(() => {
    if (!tree || scope === 'ALL' || !myDepartmentId) return departments;
    const visible = scope === 'DEPT_TREE' ? collectSubtreeIds(tree, myDepartmentId) : new Set([myDepartmentId]);
    return departments.filter((d) => visible.has(d.id));
  }, [tree, departments, scope, myDepartmentId]);
  // 고를 수 있는 가장 위 부서를 들여쓰기 없이 보여 줌
  const baseDepth = filterDepartments.length ? Math.min(...filterDepartments.map((d) => d.depth)) : 0;

  const params = useMemo(
    () => ({
      month,
      departmentId: departmentId || undefined,
      includeSubDepartments: departmentId ? includeSub : undefined,
    }),
    [month, departmentId, includeSub],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await attendanceApi.monthly(params));
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    load();
  }, [load]);

  const exportCsv = async () => {
    setBusy('csv');
    try {
      const { blob, filename } = await attendanceApi.exportCsv(params);
      saveBlob(blob, filename);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const rejudge = async () => {
    setBusy('rejudge');
    try {
      const run = await attendanceApi.rejudge(rejudgeDate);
      toast.success(`${formatDay(rejudgeDate)}을 다시 판정했습니다 (처리 ${run.processedCount ?? run.processed}건).`);
      setRejudgeOpen(false);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const today = todayLocal();
  const missingDays = data ? data.days : [];

  return (
    <div className="pg-Dt pg-root">
      <main className="main">
        <div className="tt">
          <div>
            <h1>{scope === 'ALL' ? '전사 근태' : '우리 팀 근태'}</h1>
            <p className="sub">한 달 근태를 사원 × 날짜로 봅니다. 칸을 누르면 그날 기록과 판정 근거가 나옵니다.</p>
          </div>
          <div className="acts">
            {canRejudge && (
              <button type="button" className="b" onClick={() => setRejudgeOpen(true)}>
                다시 판정
              </button>
            )}
            <button type="button" className="b" disabled={busy === 'csv'} onClick={exportCsv}>
              엑셀(CSV) 내려받기
            </button>
          </div>
        </div>

        <div className="flt">
          <div className="mon">
            <button
              type="button"
              className="b s"
              onClick={() => setMonth((m) => shiftMonth(m, -1))}
              aria-label="이전 달"
            >
              ‹
            </button>
            <b>{monthLabel(month)}</b>
            <button
              type="button"
              className="b s"
              disabled={month >= thisMonth()}
              onClick={() => setMonth((m) => shiftMonth(m, 1))}
              aria-label="다음 달"
            >
              ›
            </button>
          </div>
          <select
            className="in"
            aria-label="부서"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
          >
            <option value="">{scope === 'ALL' ? '전체 부서' : '볼 수 있는 모든 부서'}</option>
            {filterDepartments.map((d) => (
              <option key={d.id} value={d.id}>
                {'　'.repeat(d.depth - baseDepth)}
                {d.name}
              </option>
            ))}
          </select>
          {departmentId && (
            <label className="ck" style={{ lineHeight: '36px' }}>
              <input type="checkbox" checked={includeSub} onChange={(e) => setIncludeSub(e.target.checked)} />
              하위 부서 포함
            </label>
          )}
          <ul
            className="lg"
            style={{ margin: '0 0 0 auto', padding: 0, listStyle: 'none', flexWrap: 'wrap' }}
            aria-label="범례"
          >
            {LEGEND_CODES.map((code) => (
              <li key={code} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <span
                  className={`cc t-${CELL_META[code].tone}`}
                  style={{ width: 18, height: 18, fontSize: 10, cursor: 'default' }}
                >
                  {CELL_META[code].short}
                </span>
                {CELL_META[code].label}
              </li>
            ))}
          </ul>
        </div>

        <DtState
          loading={loading && !data && !error}
          error={Boolean(error)}
          onRetry={load}
          empty={data && data.rows.length === 0}
          emptyText="이 조건에 맞는 사원이 없어요"
        >
          {data && (
            <div className="mx" style={loading ? { opacity: 0.6 } : undefined}>
              <table>
                <thead>
                  <tr>
                    <th className="nm">사원</th>
                    {missingDays.map((d) => (
                      <th
                        key={d.date}
                        title={d.holidayName || undefined}
                        className={`${d.dayType !== 'WORKDAY' ? 'off' : ''}${d.date === today ? ' td' : ''}`}
                      >
                        {Number(d.date.slice(8))}
                        <small>{WEEKDAY_SHORT[d.weekday]}</small>
                      </th>
                    ))}
                    {['지각', '조퇴', '결근', '누락', '휴가'].map((h) => (
                      <th key={h} className="sm">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={r.user.id}>
                      <td className="nm">
                        <b>{r.user.name}</b>
                        <small>
                          {r.user.department} · {r.user.title}
                        </small>
                      </td>
                      {r.cells.map((c) => {
                        const meta = CELL_META[c.code] || CELL_META.NONE;
                        return (
                          <td key={c.date} className={c.date === today ? 'td' : ''}>
                            <button
                              type="button"
                              className={`cc t-${meta.tone}`}
                              data-demo={c.date === today && r.user.name === '강태오' ? 'monthly-today' : undefined}
                              disabled={c.code === 'FUTURE'}
                              onClick={() => setSelected({ user: r.user, date: c.date, code: c.code })}
                              aria-label={`${r.user.name} ${Number(c.date.slice(5, 7))}월 ${Number(c.date.slice(8))}일 ${meta.label || '기록 없음'}`}
                            >
                              {meta.short}
                            </button>
                          </td>
                        );
                      })}
                      {[r.totals.late, r.totals.early, r.totals.absent, r.totals.missing, r.totals.leaveDays].map(
                        (v, i) => (
                          <td key={i} className={`sm${v > 0 && i < 4 ? ' hot' : ''}`}>
                            {v}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DtState>
        {data?.rows.length > 0 && (
          <p className="hint">총 {data.rows.length}명 · 결근과 퇴근 누락은 다음 날 새벽에 확정됩니다.</p>
        )}
      </main>

      <CellDetail target={selected} onClose={() => setSelected(null)} />

      {rejudgeOpen && (
        <DtModal
          title="그날을 다시 판정할까요?"
          onClose={() => setRejudgeOpen(false)}
          footer={
            <>
              <button type="button" onClick={() => setRejudgeOpen(false)}>
                취소
              </button>
              <button type="button" className="p" disabled={busy === 'rejudge'} onClick={rejudge}>
                다시 판정
              </button>
            </>
          }
        >
          <p style={{ marginTop: 0 }}>
            공휴일을 늦게 등록했거나 휴가가 뒤늦게 승인된 날을 다시 계산합니다. 이미 정정 결재로 바뀐 기록은 그대로
            둡니다.
          </p>
          <div className="fr" style={{ gridTemplateColumns: '60px 1fr', paddingBottom: 4 }}>
            <label className="k" htmlFor="rejudge-date">
              날짜
            </label>
            <input
              id="rejudge-date"
              className="in"
              type="date"
              max={shiftDate(today, -1)}
              value={rejudgeDate}
              onChange={(e) => setRejudgeDate(e.target.value)}
            />
          </div>
        </DtModal>
      )}
    </div>
  );
}
