import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { roleApi } from '@/api/roles';
import { departmentApi } from '@/api/org';
import { useAuthStore } from '@/store/authStore';
import { MENU, SCOPES, SCOPE_LABELS } from '@/lib/permissions';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { confirm } from '@/lib/confirm';
import { EmptyState, PageLoader } from '@/components/ui';
import RoleFormModal from './roles/RoleFormModal';
import RoleMembersModal from './roles/RoleMembersModal';
import '../design/ToneAdminRoles.css';

const permKey = (p) => JSON.stringify([p.view, p.create, p.update, p.delete, p.scope]);
const sameList = (a, b) => JSON.stringify(a.map(permKey)) === JSON.stringify(b.map(permKey));

const ACTIONS = [
  { key: 'view', action: 'V', label: '조회' },
  { key: 'create', action: 'C', label: '등록' },
  { key: 'update', action: 'U', label: '수정' },
  { key: 'delete', action: 'D', label: '삭제' },
];

/** 시안에서 쓰는 메뉴 이름·묶음 이름 */
const MENU_LABEL = {
  APPROVAL_INBOX: '결재함',
  APPROVAL_DRAFT: '결재 올리기',
  APPROVAL_FORM: '결재 양식',
  MY_ATTENDANCE: '내 근태',
  ATTENDANCE_MONTHLY: '전사 근태',
  LEAVE_ADMIN: '연차 관리',
  DEPARTMENT: '부서',
  EMPLOYEE: '사원',
  ROLE: '역할·권한',
  PROJECT: '프로젝트',
  HOLIDAY: '공휴일',
};
const GROUP_LABEL = { '업무·시스템': '업무' };

/** 관리자 센터 왼쪽 메뉴 순서 */
const ADMIN_ORDER = ['EMPLOYEE', 'DEPARTMENT', 'ROLE', 'HOLIDAY', 'APPROVAL_FORM', 'ATTENDANCE_MONTHLY', 'LEAVE_ADMIN'];

const LockIcon = () => (
  <svg viewBox="0 0 16 16" aria-label="수정 불가">
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.2" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </svg>
);

export default function RolesPage() {
  const can = useAuthStore((s) => s.can);
  const canCreate = can(MENU.ROLE, 'C');
  const canUpdate = can(MENU.ROLE, 'U');
  const canDelete = can(MENU.ROLE, 'D');

  const [menus, setMenus] = useState([]);
  const [roles, setRoles] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState('perm');
  const [detail, setDetail] = useState(null);
  const [draft, setDraft] = useState([]);
  const [members, setMembers] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [modal, setModal] = useState(null);
  const [company, setCompany] = useState('');

  const loadRoles = useCallback(async () => {
    const list = await roleApi.list();
    setRoles(list);
    return list;
  }, []);

  useEffect(() => {
    Promise.all([roleApi.menus(), loadRoles()])
      .then(([m, list]) => {
        setMenus(m);
        setSelectedId((prev) => prev ?? list.find((r) => r.code === 'CUSTOM_4')?.id ?? list[0]?.id);
      })
      .catch((err) => setLoadError(getErrorMessage(err)));
    departmentApi
      .tree()
      .then((t) => setCompany(t?.name || ''))
      .catch(() => {});
  }, [loadRoles]);

  const loadDetail = useCallback(async (id) => {
    if (!id) return;
    const [d, m] = await Promise.all([roleApi.permissions(id), roleApi.members(id, { size: 100 })]);
    setDetail(d);
    setDraft(d.permissions);
    setMembers(m);
  }, []);

  useEffect(() => {
    loadDetail(selectedId).catch((err) => toast.error(getErrorMessage(err)));
  }, [selectedId, loadDetail]);

  const role = roles?.find((r) => r.id === selectedId);
  const dirty = Boolean(detail && !sameList(draft, detail.permissions));
  const savedByMenu = useMemo(
    () => Object.fromEntries((detail?.permissions || []).map((p) => [p.menu, p])),
    [detail],
  );
  const changes = useMemo(() => {
    if (!detail) return [];
    const out = [];
    draft.forEach((p) => {
      const before = savedByMenu[p.menu];
      if (!before || permKey(before) === permKey(p)) return;
      const m = menus.find((x) => x.code === p.menu);
      const what = ACTIONS.filter((a) => Boolean(p[a.key]) !== Boolean(before[a.key])).map(
        (a) => `${MENU_LABEL[p.menu] || m?.name} ${a.label.replace('조회', '조회')} 권한 ${p[a.key] ? '추가' : '해제'}`,
      );
      out.push(what[0] || `${MENU_LABEL[p.menu] || m?.name} 데이터 범위 변경`);
    });
    return out;
  }, [draft, detail, savedByMenu, menus]);

  const selectRole = async (id) => {
    if (id === selectedId) return;
    if (dirty) {
      const ok = await confirm({
        title: '저장하지 않은 변경이 있습니다',
        description: '다른 역할로 옮기면 바꾼 권한이 사라집니다.',
        confirmText: '버리고 이동',
        tone: 'danger',
      });
      if (!ok) return;
    }
    setDetail(null);
    setMembers(null);
    setTab('perm');
    setSelectedId(id);
  };

  const save = async () => {
    if (!dirty || saving) return;
    setSaving(true);
    try {
      await roleApi.savePermissions(selectedId, draft);
      toast.success(`'${role.name}' 권한을 저장했습니다. 이 역할의 사원에게 바로 적용됩니다.`);
      await loadDetail(selectedId);
      useAuthStore.getState().loadSession();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const removeRole = async () => {
    const ok = await confirm({
      title: `'${role.name}' 역할을 삭제할까요?`,
      description: '이 역할을 가진 사원이 있으면 삭제할 수 없습니다.',
      confirmText: '삭제',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await roleApi.remove(role.id);
      toast.success('역할을 삭제했습니다.');
      const list = await loadRoles();
      setDetail(null);
      setSelectedId(list[0]?.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const removeMember = async (user) => {
    const ok = await confirm({
      title: `${user.name}님에게서 '${role.name}' 역할을 뺄까요?`,
      confirmText: '빼기',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await roleApi.removeMember(role.id, user.id);
      toast.success('역할을 뺐습니다.');
      await Promise.all([loadDetail(selectedId), loadRoles()]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const byMenu = useMemo(() => Object.fromEntries(draft.map((p) => [p.menu, p])), [draft]);
  const groups = useMemo(() => {
    const out = [];
    menus.forEach((m) => {
      const name = GROUP_LABEL[m.group] || m.group;
      const last = out[out.length - 1];
      if (last && last.name === name) last.items.push(m);
      else out.push({ name, items: [m] });
    });
    return out;
  }, [menus]);

  const update = (menu, patch) =>
    setDraft((list) =>
      list.map((p) => {
        if (p.menu !== menu.code) return p;
        const next = { ...p, ...patch };
        const anyOn = ACTIONS.some((a) => next[a.key]);
        if (menu.scopeApplicable) next.scope = anyOn ? next.scope || 'SELF' : null;
        return next;
      }),
    );

  const summary = useMemo(() => {
    const on = (code) => Boolean(byMenu[code]?.view || byMenu[code]?.create || byMenu[code]?.update);
    const visible = [];
    if (on('APPROVAL_INBOX') || on('APPROVAL_DRAFT')) visible.push('전자결재');
    if (on('MY_ATTENDANCE')) visible.push('근태·휴가');
    visible.push('캘린더');
    if (byMenu.PROJECT?.view) visible.push('프로젝트');
    const admin = ADMIN_ORDER.filter((code) => byMenu[code]?.view).map((code) => MENU_LABEL[code]);
    return { visible, admin };
  }, [byMenu]);

  if (loadError)
    return <EmptyState icon={KeyRound} title="역할을 불러오지 못했습니다" description={loadError} className="py-24" />;
  if (!roles) return <PageLoader />;

  const systemRoles = roles.filter((r) => r.system);
  const customRoles = roles.filter((r) => !r.system);
  const locked = detail?.role.locked;
  const editable = canUpdate && !locked;
  const memberIds = new Set((members?.content || []).map((m) => m.id));
  const stop = (fn) => (e) => {
    e.preventDefault();
    fn();
  };

  const roleItem = (r) => (
    <a
      key={r.id}
      className={`ro${r.id === selectedId ? ' on' : ''}`}
      href={`#role-${r.id}`}
      aria-current={r.id === selectedId ? 'true' : undefined}
      onClick={stop(() => selectRole(r.id))}
    >
      <b>{r.name}</b>
      {r.locked && <LockIcon />}
      <small>{r.memberCount}명</small>
    </a>
  );

  return (
    <div className="pg-ToneAdminRoles pg-root">
      <main className="main">
        <div className="hh">
          <h1>역할·권한</h1>
          <span>{company}</span>
          {canCreate && (
            <a className="add" href="#new-role" onClick={stop(() => setModal('create'))}>
              + 역할 만들기
            </a>
          )}
        </div>
        <div className="cols">
          <div>
            <div className="rk">기본 역할</div>
            {systemRoles.map(roleItem)}
            <div className="rk mt">직접 만든 역할</div>
            {customRoles.length ? customRoles.map(roleItem) : <p className="rhelp">아직 없습니다.</p>}
            <p className="rhelp">사원 한 명이 역할을 여러 개 가질 수 있습니다. 권한이 겹치면 넓은 쪽이 적용됩니다.</p>
          </div>

          <section className="dp">
            {!detail || !role ? (
              <PageLoader />
            ) : (
              <>
                <div className="dh">
                  <h3>{role.name}</h3>
                  <span className="tag">{role.system ? '기본 역할' : '직접 만든 역할'}</span>
                  <span className="lk">
                    {!role.system && canUpdate && (
                      <a href="#edit-role" onClick={stop(() => setModal('edit'))}>
                        정보 수정
                      </a>
                    )}
                    {!role.system && canDelete && (
                      <a className="x" href="#del-role" onClick={stop(removeRole)}>
                        삭제
                      </a>
                    )}
                  </span>
                </div>
                <p className="ds">{role.description || '설명이 없습니다.'}</p>
                <div className="tb" role="tablist" aria-label="역할 정보">
                  <a
                    className={tab === 'perm' ? 'on' : ''}
                    role="tab"
                    aria-selected={tab === 'perm'}
                    href="#perm"
                    onClick={stop(() => setTab('perm'))}
                  >
                    권한
                  </a>
                  <a
                    className={tab === 'members' ? 'on' : ''}
                    role="tab"
                    aria-selected={tab === 'members'}
                    href="#members"
                    onClick={stop(() => setTab('members'))}
                  >
                    사원<b>{members?.page.totalElements ?? 0}</b>
                  </a>
                </div>

                {tab === 'perm' ? (
                  <>
                    <div className="sum">
                      <span className="k">보이는 메뉴</span>
                      <span className="v">
                        {summary.visible.map((n, i) => (
                          <Fragment key={n}>
                            {i > 0 && <i>·</i>}
                            {n}
                          </Fragment>
                        ))}
                      </span>
                      <span className="k">관리자 센터</span>
                      <span className="v">
                        {summary.admin.length === 0
                          ? '없음'
                          : summary.admin.map((n, i) => (
                              <Fragment key={n}>
                                {i > 0 && <i>·</i>}
                                {n}
                              </Fragment>
                            ))}
                      </span>
                    </div>
                    <div className="pg th">
                      <span>메뉴</span>
                      {ACTIONS.map((a) => (
                        <span key={a.key}>{a.label}</span>
                      ))}
                      <span>데이터 범위</span>
                    </div>
                    {groups.map((g) => (
                      <Fragment key={g.name}>
                        <div className="gp">{g.name}</div>
                        {g.items.map((m) => {
                          const p = byMenu[m.code];
                          if (!p) return null;
                          const anyOn = ACTIONS.some((a) => p[a.key]);
                          const changed = savedByMenu[m.code] && permKey(savedByMenu[m.code]) !== permKey(p);
                          const label = MENU_LABEL[m.code] || m.name;
                          return (
                            <div key={m.code} className={`pg r${changed ? ' ch' : ''}`}>
                              <span className={`n${anyOn ? '' : ' off'}`}>{label}</span>
                              {ACTIONS.map((a) =>
                                m.allowedActions.includes(a.action) ? (
                                  <span key={a.key} className="c">
                                    <button
                                      type="button"
                                      role="checkbox"
                                      aria-checked={Boolean(p[a.key])}
                                      aria-label={`${label} ${a.label}`}
                                      disabled={!editable}
                                      className={`cb${p[a.key] ? ' on' : ''}`}
                                      onClick={() => update(m, { [a.key]: !p[a.key] })}
                                    >
                                      {p[a.key] ? '✓' : ''}
                                    </button>
                                  </span>
                                ) : (
                                  <span key={a.key} className="c na">
                                    —
                                  </span>
                                ),
                              )}
                              {m.scopeApplicable ? (
                                <span>
                                  <select
                                    className={`dd${anyOn ? '' : ' off'}`}
                                    aria-label={`${label} 데이터 범위`}
                                    value={p.scope || ''}
                                    disabled={!editable || !anyOn}
                                    onChange={(e) => update(m, { scope: e.target.value })}
                                  >
                                    {!anyOn && <option value="">—</option>}
                                    {SCOPES.map((s) => (
                                      <option key={s} value={s}>
                                        {SCOPE_LABELS[s]}
                                      </option>
                                    ))}
                                  </select>
                                </span>
                              ) : (
                                <span className="dash">—</span>
                              )}
                            </div>
                          );
                        })}
                      </Fragment>
                    ))}
                    {dirty && editable && (
                      <div className="sv">
                        <span className="m">
                          <b>변경 {changes.length}건</b> · {changes.slice(0, 2).join(', ')}
                          {changes.length > 2 ? ` 외 ${changes.length - 2}건` : ''}. 저장하면 {role.name}{' '}
                          {role.memberCount}명에게 바로 적용됩니다.
                        </span>
                        <a className="o" href="#undo" onClick={stop(() => setDraft(detail.permissions))}>
                          되돌리기
                        </a>
                        <a className={`p${saving ? ' off' : ''}`} href="#save" onClick={stop(save)}>
                          저장
                        </a>
                      </div>
                    )}
                    {locked && (
                      <p className="rhelp">
                        관리소장은 모든 권한을 가지며 바꿀 수 없습니다. 관리소장이 한 명도 없게 되는 변경(역할 빼기,
                        퇴사 처리)은 막힙니다.
                      </p>
                    )}
                  </>
                ) : (
                  <div className="mb">
                    {canUpdate && (
                      <div className="mh">
                        <a className="add2" href="#add-member" onClick={stop(() => setModal('members'))}>
                          + 사원 추가
                        </a>
                      </div>
                    )}
                    <div className="pg th mr">
                      <span>이름</span>
                      <span>아이디</span>
                      <span>부서</span>
                      <span>직급</span>
                    </div>
                    {members.content.length === 0 && <p className="rhelp">이 역할을 가진 사원이 없습니다.</p>}
                    {members.content.map((m) => (
                      <div key={m.id} className="pg r mr">
                        <span className="n">{m.name}</span>
                        <span className="d">{m.loginId}</span>
                        <span className="d">{m.department?.name}</span>
                        <span className="d">
                          {m.position}
                          {canUpdate && (
                            <a className="rm" href="#remove" onClick={stop(() => removeMember(m))}>
                              빼기
                            </a>
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>

      <RoleFormModal
        open={modal === 'create' || modal === 'edit'}
        role={modal === 'edit' ? role : null}
        onClose={() => setModal(null)}
        onSaved={async (saved) => {
          setModal(null);
          await loadRoles();
          if (saved?.id) setSelectedId(saved.id);
        }}
      />
      <RoleMembersModal
        open={modal === 'members'}
        role={role}
        existingIds={memberIds}
        onClose={() => setModal(null)}
        onAdded={async () => {
          setModal(null);
          await Promise.all([loadDetail(selectedId), loadRoles()]);
        }}
      />
    </div>
  );
}
