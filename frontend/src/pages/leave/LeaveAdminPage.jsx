import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { leaveAdminApi } from '@/api/leave';
import { collectSubtreeIds, flattenTree } from '@/lib/orgTree';
import { departmentApi } from '@/api/org';
import { useAuthStore } from '@/store/authStore';
import { MENU } from '@/lib/permissions';
import { formatDate } from '@/lib/approval';
import { DtPager, DtState, SearchIcon } from '@/components/detail/Dt';
import '@/pages/design/detail.css';
import LeaveLedgerModal from './admin/LeaveLedgerModal';
import LeaveAdjustModal from './admin/LeaveAdjustModal';
import GrantRunsBar from './admin/GrantRunsBar';

const PAGE_SIZE = 15;

export default function LeaveAdminPage() {
  const can = useAuthStore((s) => s.can);
  const scope = useAuthStore((s) => s.scopeOf(MENU.LEAVE_ADMIN));
  const myDepartmentId = useAuthStore((s) => s.user?.department?.id);
  const canAdjust = can(MENU.LEAVE_ADMIN, 'C');
  const canRun = can(MENU.LEAVE_ADMIN, 'U') && scope === 'ALL';
  const thisYear = new Date().getFullYear();

  const [year, setYear] = useState(thisYear);
  const [q, setQ] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [page, setPage] = useState(0);
  const [tree, setTree] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(false);
  const [selId, setSelId] = useState(null);
  const [ledgerRow, setLedgerRow] = useState(null);
  const [adjustRow, setAdjustRow] = useState(null);

  useEffect(() => {
    departmentApi
      .tree()
      .then(setTree)
      .catch(() => {});
  }, []);
  const departments = useMemo(() => flattenTree(tree), [tree]);
  const filterDepartments = useMemo(() => {
    if (!tree || scope === 'ALL' || !myDepartmentId) return departments;
    const visible = scope === 'DEPT_TREE' ? collectSubtreeIds(tree, myDepartmentId) : new Set([myDepartmentId]);
    return departments.filter((d) => visible.has(d.id));
  }, [tree, departments, scope, myDepartmentId]);
  const baseDepth = filterDepartments.length ? Math.min(...filterDepartments.map((d) => d.depth)) : 0;

  useEffect(() => setPage(0), [year, q, departmentId]);

  const load = useCallback(async () => {
    try {
      setResult(
        await leaveAdminApi.balances({
          year,
          q: q.trim() || undefined,
          departmentId: departmentId || undefined,
          page,
          size: PAGE_SIZE,
        }),
      );
      setError(false);
    } catch {
      setError(true);
    }
  }, [year, q, departmentId, page]);

  useEffect(() => {
    const id = setTimeout(load, 250);
    return () => clearTimeout(id);
  }, [load]);

  const rows = result?.content || [];
  const pageInfo = result?.page;
  const missing = rows.filter((r) => r.hireDateMissing).length;
  const sel = rows.find((r) => r.user.id === selId) || rows[0] || null;
  const adj = (n) => (n > 0 ? `+${n}` : String(n));

  return (
    <div className="pg-Dt pg-root">
      <main className="main">
        <div className="tt">
          <h1>
            연차 관리<span>{pageInfo ? `${pageInfo.totalElements}명` : ''}</span>
          </h1>
          <div className="acts">
            <label className="sch">
              <SearchIcon />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="이름 또는 아이디 앞부분"
                aria-label="이름 또는 아이디 검색"
              />
            </label>
            <select
              className="in"
              style={{ width: 170, height: 36 }}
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
          </div>
        </div>
        <p className="hint" style={{ margin: '6px 0 14px' }}>
          사원별 연차를 보고, 원장을 확인하고, 필요하면 조정합니다. 모든 변경은 원장에 한 줄씩 쌓입니다.
        </p>

        {canRun && <GrantRunsBar />}

        {missing > 0 && (
          <div className="warn" style={{ marginTop: 0, marginBottom: 12 }}>
            입사일이 없는 사원 {missing}명은 연차 자동 부여에서 빠집니다.{' '}
            <Link to="/org/employees" style={{ textDecoration: 'underline' }}>
              사원 관리
            </Link>
            에서 입사일을 채워 주세요.
          </div>
        )}

        <div className="p2" style={{ marginTop: 8 }}>
          <div>
            <div className="tbl" style={{ '--cols': 'minmax(0,1fr) 100px 70px 70px 80px' }}>
              <div className="tr th">
                <span>사원</span>
                <span>입사일</span>
                <span className="r">부여</span>
                <span className="r">사용</span>
                <span className="r">사용 가능</span>
              </div>
              <DtState
                loading={!result && !error}
                error={error}
                onRetry={load}
                empty={result && rows.length === 0}
                emptyText="조건에 맞는 사원이 없어요"
              >
                {rows.map((r) => (
                  <div
                    key={r.user.id}
                    className={`tr hv${sel?.user.id === r.user.id ? ' on' : ''}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelId(r.user.id)}
                    onKeyDown={(e) => e.key === 'Enter' && setSelId(r.user.id)}
                  >
                    <span className="ell">
                      <b>
                        {r.user.name} <span style={{ fontWeight: 400, color: '#6b7684' }}>{r.user.title}</span>
                      </b>
                      <small>{r.user.department}</small>
                    </span>
                    <span className="m">
                      {r.hireDateMissing ? <em className="tag or">입사일 없음</em> : formatDate(r.hireDate)}
                    </span>
                    <span className="r">{r.granted}</span>
                    <span className="r">{r.used}</span>
                    <span className="r">
                      <b>{r.available}</b>
                    </span>
                  </div>
                ))}
              </DtState>
            </div>
            {pageInfo && (
              <DtPager
                page={page}
                pages={pageInfo.totalPages}
                total={pageInfo.totalElements}
                from={page * PAGE_SIZE + 1}
                to={page * PAGE_SIZE + rows.length}
                onPage={setPage}
              />
            )}
          </div>
          <aside className="dp">
            {sel ? (
              <>
                <h2>
                  {sel.user.name}{' '}
                  <span style={{ fontSize: 14, fontWeight: 400, color: '#6b7684' }}>{sel.user.title}</span>
                </h2>
                <p className="sb">
                  {sel.user.department} · {year}년
                </p>
                <div className="info">
                  <span className="k">부여</span>
                  <span>{sel.granted}일</span>
                  <span className="k">사용</span>
                  <span>{sel.used}일</span>
                  <span className="k">결재 중</span>
                  <span style={{ color: sel.reserved > 0 ? '#b45309' : undefined }}>{sel.reserved}일</span>
                  <span className="k">조정</span>
                  <span>{adj(sel.adjusted)}일</span>
                  <span className="k">사용 가능</span>
                  <b style={{ fontSize: 18 }}>{sel.available}일</b>
                </div>
                <div className="ft">
                  <button type="button" className="b" onClick={() => setLedgerRow(sel)}>
                    원장 보기
                  </button>
                  {canAdjust && (
                    <button type="button" className="b p" onClick={() => setAdjustRow(sel)}>
                      연차 조정
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className="hint">왼쪽에서 사원을 고르면 연차 내역이 보여요.</p>
            )}
          </aside>
        </div>
      </main>

      <LeaveLedgerModal row={ledgerRow} year={year} onClose={() => setLedgerRow(null)} />
      <LeaveAdjustModal
        row={adjustRow}
        year={year}
        onClose={() => setAdjustRow(null)}
        onDone={() => {
          setAdjustRow(null);
          load();
        }}
      />
    </div>
  );
}
