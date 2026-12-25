import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { departmentApi } from '@/api/org';
import { userApi } from '@/api/users';
import { useAuthStore } from '@/store/authStore';
import { MENU, USER_STATUS_META } from '@/lib/permissions';
import { getErrorCode, getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { confirm } from '@/lib/confirm';
import { DtError, DtSkeleton } from '@/components/detail/Dt';
import '@/pages/design/detail.css';
import TreeNode from './departments/TreeNode';
import DepartmentFormModal from './departments/DepartmentFormModal';
import DepartmentMoveModal from './departments/DepartmentMoveModal';
import DepartmentHeadModal from './departments/DepartmentHeadModal';

export default function DepartmentsPage() {
  const navigate = useNavigate();
  const can = useAuthStore((s) => s.can);
  const canCreate = can(MENU.DEPARTMENT, 'C');
  const canUpdate = can(MENU.DEPARTMENT, 'U');
  const canDelete = can(MENU.DEPARTMENT, 'D');
  const canSeeEmployees = can(MENU.EMPLOYEE, 'V');

  const [tree, setTree] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [detail, setDetail] = useState(null);
  const [members, setMembers] = useState([]);
  const [membersError, setMembersError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [detailLoading, setDetailLoading] = useState(false);
  const [name, setName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [modal, setModal] = useState(null); // 'add' | 'move' | 'head'

  const loadTree = useCallback(async () => {
    const t = await departmentApi.tree();
    setTree(t);
    return t;
  }, []);

  const loadDetail = useCallback(
    async (id) => {
      if (!id) return;
      setDetailLoading(true);
      try {
        const d = await departmentApi.get(id);
        setDetail(d);
        setName(d.name);
        if (canSeeEmployees) {
          try {
            const list = await userApi.list({ departmentId: id, size: 100 });
            setMembers(list.content.filter((m) => m.status !== 'RETIRED'));
            setMembersError('');
          } catch (err) {
            setMembers([]);
            setMembersError(
              getErrorCode(err) === 'ACCESS_DENIED'
                ? '이 부서의 사원은 볼 수 있는 범위 밖입니다.'
                : getErrorMessage(err),
            );
          }
        }
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setDetailLoading(false);
      }
    },
    [canSeeEmployees],
  );

  useEffect(() => {
    loadTree()
      .then((t) => setSelectedId((prev) => prev ?? t.children[0]?.id ?? t.id))
      .catch((err) => setLoadError(getErrorMessage(err)));
  }, [loadTree, reloadKey]);

  useEffect(() => {
    loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const refresh = async (nextId = selectedId) => {
    await loadTree();
    if (nextId === selectedId) await loadDetail(nextId);
    else setSelectedId(nextId);
  };

  const toggle = (id) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const saveName = async () => {
    setSavingName(true);
    try {
      await departmentApi.update(detail.id, { name: name.trim() });
      toast.success('부서명을 바꿨습니다.');
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingName(false);
    }
  };

  const clearHead = async () => {
    const ok = await confirm({
      title: '부서장을 비울까요?',
      description: '비어 있는 동안 이 부서 사원의 결재는 상위 부서장에게 넘어갑니다.',
      confirmText: '비우기',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await departmentApi.clearHead(detail.id);
      toast.success('부서장을 비웠습니다.');
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const removeDepartment = async () => {
    const ok = await confirm({
      title: `'${detail.name}' 부서를 삭제할까요?`,
      description: '삭제한 부서는 되돌릴 수 없습니다.',
      confirmText: '삭제',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await departmentApi.remove(detail.id);
      toast.success('부서를 삭제했습니다.');
      await refresh(detail.parentId);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loadError)
    return (
      <div className="pg-Dt pg-root">
        <main className="main">
          <DtError
            onRetry={() => {
              setLoadError('');
              setReloadKey((n) => n + 1);
            }}
          />
        </main>
      </div>
    );
  if (!tree)
    return (
      <div className="pg-Dt pg-root">
        <main className="main">
          <DtSkeleton rows={5} />
        </main>
      </div>
    );

  const isRoot = detail && detail.parentId === null;
  const notEmpty = detail && (detail.directMemberCount > 0 || detail.childCount > 0);
  const nameChanged = detail && name.trim() && name.trim() !== detail.name;

  return (
    <div className="pg-Dt pg-root">
      <main className="main">
        <div className="tt">
          <h1>
            부서<span>전체 {tree.totalMemberCount}명</span>
          </h1>
          <div className="acts">
            {canCreate && (
              <button type="button" className="b p" onClick={() => setModal('add')}>
                부서 추가
              </button>
            )}
          </div>
        </div>
        <p className="hint" style={{ margin: '6px 0 0' }}>
          조직도를 만들고 부서장을 정합니다. 부서장은 결재선에서 자동으로 결재자가 됩니다. 부서별 근무 시간은 근무 시간
          메뉴에서 정합니다.
        </p>
        <div className="p2 tree">
          <div className="dtree">
            <ul role="tree" aria-label="조직도" style={{ margin: 0, padding: 0 }}>
              <TreeNode
                node={tree}
                depth={0}
                selectedId={selectedId}
                collapsed={collapsed}
                onSelect={setSelectedId}
                onToggle={toggle}
              />
            </ul>
          </div>
          <aside className="dp">
            {!detail ? (
              <DtSkeleton rows={4} />
            ) : (
              <>
                <p className="sb" style={{ margin: 0 }}>
                  {detail.path.length ? detail.path.map((p) => p.name).join(' › ') : '최상위 부서'}
                </p>
                <h2>{detail.name}</h2>
                <p className="sb">
                  직속 {detail.directMemberCount}명 · 하위 부서 {detail.childCount}개
                  {detailLoading ? ' · 불러오는 중' : ''}
                </p>
                <div className="info">
                  <label className="k" htmlFor="dept-detail-name">
                    부서 이름
                  </label>
                  {canUpdate ? (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        id="dept-detail-name"
                        className="in"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                      />
                      <button
                        type="button"
                        className={`b${nameChanged && !savingName ? '' : ' off'}`}
                        disabled={!nameChanged || savingName}
                        onClick={saveName}
                      >
                        저장
                      </button>
                    </div>
                  ) : (
                    <span>{detail.name}</span>
                  )}
                  <span className="k">부서 코드</span>
                  <span>{detail.code}</span>
                  <span className="k">부서장</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {detail.head ? (
                      <>
                        <b>{detail.head.name}</b>
                        <span style={{ color: '#6b7684' }}>{detail.head.position}</span>
                      </>
                    ) : (
                      <b style={{ color: '#b45309' }}>지정되지 않음</b>
                    )}
                    {canUpdate && (
                      <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                        {detail.head && (
                          <button type="button" className="b s" onClick={clearHead}>
                            비우기
                          </button>
                        )}
                        <button
                          type="button"
                          className={`b s${detail.head ? '' : ' p'}`}
                          disabled={!canSeeEmployees}
                          onClick={() => setModal('head')}
                        >
                          {detail.head ? '변경' : '지정'}
                        </button>
                      </span>
                    )}
                  </span>
                </div>
                {!detail.head && (
                  <div className="warn">
                    {detail.fallbackHead ? (
                      <>
                        부서장이 비어 있는 동안 이 부서 사원의 결재는{' '}
                        <b>
                          {detail.fallbackHead.departmentName} {detail.fallbackHead.name} {detail.fallbackHead.position}
                        </b>
                        에게 넘어갑니다.
                      </>
                    ) : (
                      '상위 부서에도 부서장이 없어 이 부서 사원은 결재를 올릴 수 없습니다. 이 부서나 상위 부서의 부서장을 지정해 주세요.'
                    )}
                  </div>
                )}
                <div className="ft" style={{ justifyContent: 'flex-start', flexWrap: 'wrap' }}>
                  {canCreate && (
                    <button type="button" className="b" onClick={() => setModal('add')}>
                      하위 부서 추가
                    </button>
                  )}
                  {canUpdate && !isRoot && (
                    <button type="button" className="b" onClick={() => setModal('move')}>
                      옮기기
                    </button>
                  )}
                  {canDelete && !isRoot && (
                    <button
                      type="button"
                      className={`b d${notEmpty ? ' off' : ''}`}
                      disabled={notEmpty}
                      title={notEmpty ? '소속 사원이나 하위 부서가 있으면 삭제할 수 없습니다' : undefined}
                      onClick={removeDepartment}
                    >
                      삭제
                    </button>
                  )}
                </div>
                {canSeeEmployees && (
                  <div className="mem" style={{ marginTop: 26 }}>
                    <h3 className="h3b" style={{ margin: '0 0 6px', display: 'flex', alignItems: 'center' }}>
                      소속 사원 {members.length}
                      <button
                        type="button"
                        className="lnk"
                        style={{ marginLeft: 'auto' }}
                        onClick={() => navigate(`/org/employees?departmentId=${detail.id}`)}
                      >
                        사원 관리에서 보기 ›
                      </button>
                    </h3>
                    <div className="tbl" style={{ '--cols': 'minmax(0,1fr) 90px 150px' }}>
                      <div className="tr th">
                        <span>이름</span>
                        <span>직급</span>
                        <span className="r">역할</span>
                      </div>
                      {membersError ? (
                        <p className="hint" style={{ padding: '16px 8px' }}>
                          {membersError}
                        </p>
                      ) : members.length === 0 ? (
                        <p className="hint" style={{ padding: '16px 8px' }}>
                          이 부서에 직접 속한 사원이 없어요.
                        </p>
                      ) : (
                        members.map((m) => (
                          <div key={m.id} className="tr">
                            <span className="ell">
                              <b>{m.name}</b>
                              {detail.head?.id === m.id && (
                                <em className="tag bl" style={{ marginLeft: 8 }}>
                                  부서장
                                </em>
                              )}
                            </span>
                            <span className="m">{m.position}</span>
                            <span className="r">
                              {m.roles.map((r) => (
                                <em
                                  key={r.code}
                                  className={`tag ${r.code === 'CHIEF' ? 'rd' : r.code === 'LEADER' ? 'bl' : ''}`}
                                  style={{ marginLeft: 4 }}
                                >
                                  {r.name}
                                </em>
                              ))}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </aside>
        </div>
      </main>

      <DepartmentFormModal
        open={modal === 'add'}
        onClose={() => setModal(null)}
        tree={tree}
        defaultParentId={detail?.id ?? tree.id}
        onCreated={async (id) => {
          setModal(null);
          await refresh(id);
        }}
      />
      <DepartmentMoveModal
        open={modal === 'move'}
        onClose={() => setModal(null)}
        tree={tree}
        department={detail}
        onMoved={async () => {
          setModal(null);
          await refresh();
        }}
      />
      <DepartmentHeadModal
        open={modal === 'head'}
        onClose={() => setModal(null)}
        department={detail}
        members={members}
        onSaved={async () => {
          setModal(null);
          await refresh();
        }}
      />
    </div>
  );
}
