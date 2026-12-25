import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users } from 'lucide-react';
import { collectSubtreeIds, flattenTree } from '@/lib/orgTree';
import { departmentApi, positionApi } from '@/api/org';
import { roleApi } from '@/api/roles';
import { userApi } from '@/api/users';
import { useAuthStore } from '@/store/authStore';
import { MENU, USER_STATUS_META } from '@/lib/permissions';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { confirm } from '@/lib/confirm';
import { EmptyState, PageLoader } from '@/components/ui';
import { STATUS_TABS } from './employees/helpers';
import EmployeeCreateModal from './employees/EmployeeCreateModal';
import '../design/ToneAdminUsers.css';

const PAGE_SIZE = 9;

function useDebounced(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

/** 역할 칸: 사원 말고 가진 역할을 보여 주고, 없으면 '사원' */
const roleText = (u) => {
  const own = u.roles.filter((r) => r.code !== 'EMPLOYEE').map((r) => r.name);
  return own.length ? own.join('·') : '사원';
};

const sig = (f) => JSON.stringify({ ...f, roleCodes: [...f.roleCodes].sort() });

export default function EmployeesPage() {
  const [searchParams] = useSearchParams();
  const can = useAuthStore((s) => s.can);
  const scope = useAuthStore((s) => s.scopeOf(MENU.EMPLOYEE));
  const myDepartmentId = useAuthStore((s) => s.user?.department?.id);
  const canCreate = can(MENU.EMPLOYEE, 'C');
  const canUpdate = can(MENU.EMPLOYEE, 'U');
  const canViewRoles = can(MENU.ROLE, 'V');
  const canAssignRoles = canViewRoles && can(MENU.ROLE, 'U');

  const [q, setQ] = useState('');
  const debouncedQ = useDebounced(q.trim(), 300);
  const [departmentId, setDepartmentId] = useState(searchParams.get('departmentId') || '');
  const [includeSub, setIncludeSub] = useState(true);
  const [status, setStatus] = useState('ACTIVE');
  const [page, setPage] = useState(0);

  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [tree, setTree] = useState(null);
  const [positions, setPositions] = useState([]);
  const [roles, setRoles] = useState([]);
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const departments = useMemo(() => flattenTree(tree), [tree]);
  const company = departments[0]?.name;
  const filterDepartments = useMemo(() => {
    if (!tree || scope === 'ALL' || !myDepartmentId) return departments;
    const visible = scope === 'DEPT_TREE' ? collectSubtreeIds(tree, myDepartmentId) : new Set([myDepartmentId]);
    return departments.filter((d) => visible.has(d.id));
  }, [tree, departments, scope, myDepartmentId]);

  useEffect(() => {
    departmentApi
      .tree()
      .then(setTree)
      .catch(() => {});
    positionApi
      .list()
      .then(setPositions)
      .catch(() => {});
    if (canViewRoles)
      roleApi
        .list()
        .then(setRoles)
        .catch(() => {});
  }, [canViewRoles]);

  useEffect(() => setPage(0), [debouncedQ, departmentId, includeSub, status]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await userApi.list({
        q: debouncedQ || undefined,
        departmentId: departmentId || undefined,
        includeSubDepartments: departmentId ? includeSub : undefined,
        status,
        page,
        size: PAGE_SIZE,
        sort: 'hireDate,desc',
      });
      setResult(data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, departmentId, includeSub, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  const counts = result?.statusCounts || {};
  const rows = useMemo(() => result?.content || [], [result]);
  const pageInfo = result?.page;
  const selected = rows.find((r) => r.id === selectedId) || rows[0] || null;

  /* ── 오른쪽 사원 정보 ── */
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [inviting, setInviting] = useState(false);

  const initial = useMemo(
    () =>
      selected && {
        email: selected.email,
        hireDate: selected.hireDate || '',
        departmentId: String(selected.department?.id ?? ''),
        positionId: String(positions.find((p) => p.name === selected.position)?.id ?? ''),
        status: selected.status,
        roleCodes: selected.roles.map((r) => r.code),
      },
    [selected, positions],
  );

  useEffect(() => {
    setForm(initial);
    setSaveError('');
  }, [initial]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const toggleRole = (code) =>
    setForm((f) => ({
      ...f,
      roleCodes: f.roleCodes.includes(code) ? f.roleCodes.filter((c) => c !== code) : [...f.roleCodes, code],
    }));

  const roleChips = useMemo(() => {
    const list = roles.length ? roles : selected?.roles || [];
    const rank = (r) => (r.code === 'EMPLOYEE' ? 0 : r.code === 'LEADER' ? 1 : r.code === 'CHIEF' ? 9 : 5);
    return [...list].sort((a, b) => rank(a) - rank(b));
  }, [roles, selected]);

  const dirty = Boolean(form && initial && sig(form) !== sig(initial));
  const privileged = selected?.roles.some((r) => r.code !== 'EMPLOYEE');
  const emailLocked = !canUpdate || (privileged && !can(MENU.ROLE, 'U'));

  const save = async () => {
    if (!selected || !form || !dirty || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      const body = {};
      if (form.email !== initial.email) body.email = form.email.trim();
      if (form.departmentId !== initial.departmentId) body.departmentId = Number(form.departmentId);
      if (form.positionId !== initial.positionId) body.positionId = Number(form.positionId);
      if (form.hireDate !== initial.hireDate) body.hireDate = form.hireDate;
      if (Object.keys(body).length) await userApi.update(selected.id, body);
      if ([...form.roleCodes].sort().join() !== [...initial.roleCodes].sort().join())
        await userApi.setRoles(selected.id, form.roleCodes);
      if (form.status !== initial.status) await userApi.changeStatus(selected.id, form.status);
      toast.success(`${selected.name} 사원 정보를 저장했습니다.`);
    } catch (err) {
      setSaveError(getErrorMessage(err));
    } finally {
      setSaving(false);
      load();
    }
  };

  const retire = async () => {
    if (!selected || selected.status === 'RETIRED') return;
    const ok = await confirm({
      title: `${selected.name}님을 퇴사 처리할까요?`,
      description: '퇴사하면 로그인할 수 없고 재직자 목록에서 빠집니다.',
      confirmText: '퇴사 처리',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await userApi.changeStatus(selected.id, 'RETIRED');
      toast.success(`${selected.name}님을 퇴사 처리했습니다.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
    load();
  };

  const resend = async () => {
    setInviting(true);
    try {
      const r = await userApi.resendInvitation(selected.id);
      if (r?.invitationSent === false) toast.info('메일 발송이 꺼져 있어 보내지 못했습니다.');
      else toast.success(`${selected.email} 로 초대 메일을 다시 보냈습니다.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setInviting(false);
    }
  };

  const total = pageInfo?.totalElements ?? 0;
  const from = total ? pageInfo.number * PAGE_SIZE + 1 : 0;
  const to = total ? from + rows.length - 1 : 0;
  const totalPages = pageInfo?.totalPages ?? 1;
  const pageNumbers = useMemo(() => {
    const start = Math.max(0, Math.min(page - 1, totalPages - 3));
    return Array.from({ length: Math.min(3, totalPages) }, (_, i) => start + i);
  }, [page, totalPages]);

  const waiting = (u) => u.invitationPending && u.status === 'ACTIVE';
  const stop = (fn) => (e) => {
    e.preventDefault();
    fn();
  };

  return (
    <div className="pg-ToneAdminUsers pg-root">
      <main className="main">
        <div className="hh">
          <h1>사원</h1>
          <span>{company}</span>
          {canCreate && (
            <a className="add" href="#add" onClick={stop(() => setCreating(true))}>
              + 사원 추가
            </a>
          )}
        </div>
        <div className="flt">
          <div className="seg" role="tablist" aria-label="재직 상태">
            {STATUS_TABS.map((s) => (
              <span
                key={s}
                role="tab"
                aria-selected={s === status}
                tabIndex={0}
                className={s === status ? 'on' : ''}
                onClick={() => setStatus(s)}
                onKeyDown={(e) => e.key === 'Enter' && setStatus(s)}
              >
                {USER_STATUS_META[s].label}
                <b>{counts[s] ?? 0}</b>
              </span>
            ))}
          </div>
          <select className={`dd${scope === 'ALL' ? ' fix' : ''}`} aria-label="부서" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
            <option value="">{scope === 'ALL' ? '부서 전체' : '볼 수 있는 모든 부서'}</option>
            {filterDepartments.map((d) => (
              <option key={d.id} value={d.id}>
                {'　'.repeat(d.depth)}
                {d.name}
              </option>
            ))}
          </select>
          <label className="ck">
            <input type="checkbox" checked={includeSub} onChange={(e) => setIncludeSub(e.target.checked)} />
            <span className="bx">✓</span>하위 부서 포함
          </label>
          <input
            className="sr"
            type="search"
            aria-label="사원 검색"
            placeholder="이름·이메일·사번 검색"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        {error ? (
          <EmptyState icon={Users} title="사원 목록을 불러오지 못했습니다" description={error} />
        ) : !result ? (
          <PageLoader />
        ) : (
          <div className="cols">
            <div style={{ opacity: loading ? 0.6 : 1 }}>
              <div className="r th">
                <span>사번</span>
                <span>이름</span>
                <span>부서</span>
                <span>직급</span>
                <span>역할</span>
                <span>상태</span>
              </div>
              {rows.length === 0 && <div className="r empty">조건에 맞는 사원이 없어요.</div>}
              {rows.map((u) => (
                <div
                  key={u.id}
                  className={`r${selected?.id === u.id ? ' on' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedId(u.id)}
                  onKeyDown={(e) => e.key === 'Enter' && setSelectedId(u.id)}
                >
                  <span className="id">{u.loginId}</span>
                  <b>{u.name}</b>
                  <span className="d">{u.department?.name}</span>
                  <span className="d">{u.position}</span>
                  <span className="d">{roleText(u)}</span>
                  <span className={`s${waiting(u) ? ' wait' : ''}`}>
                    {waiting(u) ? '처음 로그인 전' : USER_STATUS_META[u.status].label}
                  </span>
                </div>
              ))}
              <div className="cnt">
                <span>
                  {USER_STATUS_META[status].label} {total}명 중 {from}–{to} · 입사일 최근 순
                </span>
                <div className="pages">
                  {pageNumbers.map((n) => (
                    <span
                      key={n}
                      className={n === page ? 'on' : ''}
                      role="button"
                      tabIndex={0}
                      onClick={() => setPage(n)}
                      onKeyDown={(e) => e.key === 'Enter' && setPage(n)}
                    >
                      {n + 1}
                    </span>
                  ))}
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label="다음 쪽"
                    onClick={() => page + 1 < totalPages && setPage(page + 1)}
                    onKeyDown={(e) => e.key === 'Enter' && page + 1 < totalPages && setPage(page + 1)}
                  >
                    ›
                  </span>
                </div>
              </div>
            </div>

            {selected && form && (
              <aside className="dp">
                <h3>{selected.name}</h3>
                <p className="sub">
                  {selected.loginId} · {selected.department?.name} {selected.position}
                </p>
                {waiting(selected) && (
                  <div className="lg">
                    <b>아직 처음 로그인을 하지 않았습니다.</b>
                    <br />
                    초대 메일을 보냈습니다.
                    {canCreate && (
                      <>
                        <br />
                        <a href="#invite" onClick={stop(() => !inviting && resend())}>
                          초대 메일 다시 보내기
                        </a>
                      </>
                    )}
                  </div>
                )}
                <div className="fm">
                  <span className="k">이메일</span>
                  <input className="in" value={form.email} onChange={set('email')} disabled={emailLocked} />
                  <span className="k">입사일</span>
                  <input className="in" type="date" value={form.hireDate} onChange={set('hireDate')} disabled={!canUpdate} />
                  <span className="k">부서</span>
                  <select className="in sel" value={form.departmentId} onChange={set('departmentId')} disabled={!canUpdate}>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {'　'.repeat(d.depth)}
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <span className="k">직급</span>
                  <select className="in sel" value={form.positionId} onChange={set('positionId')} disabled={!canUpdate}>
                    {positions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <span className="k">역할</span>
                  <span className="rl">
                    {roleChips.map((r) => (
                      <span
                        key={r.code}
                        role={canAssignRoles ? 'checkbox' : undefined}
                        aria-checked={canAssignRoles ? form.roleCodes.includes(r.code) : undefined}
                        tabIndex={canAssignRoles ? 0 : undefined}
                        className={form.roleCodes.includes(r.code) ? 'on' : ''}
                        onClick={() => canAssignRoles && toggleRole(r.code)}
                        onKeyDown={(e) => e.key === 'Enter' && canAssignRoles && toggleRole(r.code)}
                      >
                        {r.name}
                      </span>
                    ))}
                  </span>
                  <span className="k">상태</span>
                  <select className="in sel" value={form.status} onChange={set('status')} disabled={!canUpdate}>
                    {STATUS_TABS.map((s) => (
                      <option key={s} value={s}>
                        {USER_STATUS_META[s].label}
                      </option>
                    ))}
                  </select>
                </div>
                <p className={`nt${saveError ? ' err' : ''}`}>
                  {saveError || '역할을 바꾸면 다음 로그인부터 보이는 메뉴가 바뀝니다.'}
                </p>
                {canUpdate && (
                  <div className="bt">
                    <a className="g" href="#retire" onClick={stop(retire)}>
                      퇴사 처리
                    </a>
                    <a
                      className="o"
                      href="#cancel"
                      onClick={stop(() => {
                        setForm(initial);
                        setSaveError('');
                      })}
                    >
                      취소
                    </a>
                    <a className={`p${!dirty || saving ? ' off' : ''}`} href="#save" onClick={stop(save)}>
                      저장
                    </a>
                  </div>
                )}
              </aside>
            )}
          </div>
        )}
      </main>

      <EmployeeCreateModal
        open={creating}
        onClose={() => setCreating(false)}
        departments={departments}
        positions={positions}
        roles={roles}
        canAssignRoles={canAssignRoles}
        onCreated={() => {
          setCreating(false);
          setStatus('ACTIVE');
          load();
        }}
      />
    </div>
  );
}
