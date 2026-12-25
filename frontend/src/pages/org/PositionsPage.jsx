import { useCallback, useEffect, useState } from 'react';
import { positionApi } from '@/api/org';
import { getErrorMessage } from '@/lib/errors';
import { confirm } from '@/lib/confirm';
import { toast } from '@/lib/toast';
import { MENU } from '@/lib/permissions';
import { useAuthStore } from '@/store/authStore';
import { DtError, DtState } from '@/components/detail/Dt';
import { movePosition, positionOrder } from './departments/positionOrder';
import '@/pages/design/detail.css';

/** 직급 (P2): 왼쪽 직급 목록(높은 순) · 오른쪽 이름 바꾸기·삭제. 순서는 위아래로 옮긴 뒤 저장합니다. */
export default function PositionsPage() {
  const canCreate = useAuthStore((s) => s.can(MENU.DEPARTMENT, 'C'));
  const canUpdate = useAuthStore((s) => s.can(MENU.DEPARTMENT, 'U'));
  const canDelete = useAuthStore((s) => s.can(MENU.DEPARTMENT, 'D'));
  const [saved, setSaved] = useState(null);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(false);
  const [sel, setSel] = useState(null);
  const [name, setName] = useState('');
  const [newName, setNewName] = useState('');
  const [busy, setBusy] = useState(false);
  const [forceDirty, setForceDirty] = useState(false);

  const load = useCallback(async () => {
    try {
      const list = await positionApi.list();
      setSaved(list);
      setRows(list);
      setError(false);
      setSel((cur) => (list.some((p) => p.id === cur) ? cur : (list[0]?.id ?? null)));
    } catch {
      setError(true);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const current = rows?.find((p) => p.id === sel) || null;
  useEffect(() => setName(current?.name || ''), [current?.id, current?.name]);
  const dirty = forceDirty || (rows && rows.some((p, i) => p.id !== saved?.[i]?.id));

  const run = async (job, done) => {
    if (busy) return;
    setBusy(true);
    try {
      await job();
      if (done) toast(done);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const add = (e) => {
    e.preventDefault();
    if (!newName.trim() || dirty) return;
    run(
      async () => {
        await positionApi.create({ name: newName.trim() });
        setNewName('');
        await load();
        setForceDirty(canUpdate);
      },
      canUpdate ? '직급을 더했어요. 새 직급은 맨 앞에 들어가니 순서를 확인하고 저장해 주세요' : '직급을 더했어요',
    );
  };
  const rename = () =>
    run(async () => {
      await positionApi.update(current.id, { name: name.trim() });
      await load();
    }, '이름을 바꿨어요');
  const remove = async () => {
    const ok = await confirm({
      title: `'${current.name}' 직급을 삭제할까요?`,
      description: '이 직급을 쓰는 사원이 있으면 삭제할 수 없어요.',
      confirmText: '삭제',
      tone: 'danger',
    });
    if (!ok) return;
    run(async () => {
      await positionApi.remove(current.id);
      await load();
    }, '직급을 삭제했어요');
  };
  const saveOrder = () =>
    run(async () => {
      const list = await positionApi.saveOrder(positionOrder(rows));
      setSaved(list);
      setRows(list);
      setForceDirty(false);
    }, '순서를 저장했어요');

  return (
    <div className="pg-Dt pg-root">
      <main className="main">
        <div className="tt">
          <h1>
            직급<span>{rows ? `${rows.length}개` : ''}</span>
          </h1>
          <div className="acts">
            {dirty && canUpdate && (
              <>
                <button
                  type="button"
                  className="b"
                  onClick={() => {
                    setRows(saved);
                    setForceDirty(false);
                  }}
                >
                  순서 되돌리기
                </button>
                <button type="button" className="b p" disabled={busy} onClick={saveOrder}>
                  순서 저장
                </button>
              </>
            )}
          </div>
        </div>
        <p className="hint" style={{ margin: '6px 0 0' }}>
          직급 순서는 사원 목록과 조직도에서 사람을 늘어놓는 기준으로 쓰입니다.
        </p>
        {canCreate && (
          <form onSubmit={add} style={{ display: 'flex', gap: 8, marginTop: 18 }}>
            <input
              className="in"
              style={{ width: 260 }}
              maxLength={100}
              placeholder="새 직급 이름"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              aria-label="새 직급 이름"
            />
            <button
              type="submit"
              className={`b p${!newName.trim() || dirty ? ' off' : ''}`}
              disabled={!newName.trim() || dirty || busy}
            >
              추가
            </button>
          </form>
        )}
        <div className="p2">
          <div className="tbl" style={{ '--cols': '56px minmax(0,1fr) 92px' }}>
            <div className="tr th">
              <span>순서</span>
              <span>직급</span>
              <span className="r">{canUpdate ? '순서 바꾸기' : ''}</span>
            </div>
            {error ? (
              <DtError onRetry={load} />
            ) : (
              <DtState loading={!rows} empty={rows && rows.length === 0} emptyText="등록된 직급이 없어요">
                {(rows || []).map((p, i) => (
                  <div
                    key={p.id}
                    className={`tr hv${p.id === sel ? ' on' : ''}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSel(p.id)}
                    onKeyDown={(e) => e.key === 'Enter' && setSel(p.id)}
                  >
                    <span className="m">{i + 1}</span>
                    <span className="ell">
                      <b>{p.name}</b>
                    </span>
                    <span className="r">
                      {canUpdate && (
                        <>
                          <button
                            type="button"
                            className="b s"
                            aria-label={`${p.name} 위로`}
                            disabled={i === 0 || busy}
                            onClick={(e) => {
                              e.stopPropagation();
                              setRows((r) => movePosition(r, i, -1));
                            }}
                          >
                            ▲
                          </button>{' '}
                          <button
                            type="button"
                            className="b s"
                            aria-label={`${p.name} 아래로`}
                            disabled={i === rows.length - 1 || busy}
                            onClick={(e) => {
                              e.stopPropagation();
                              setRows((r) => movePosition(r, i, 1));
                            }}
                          >
                            ▼
                          </button>
                        </>
                      )}
                    </span>
                  </div>
                ))}
              </DtState>
            )}
          </div>
          <aside className="dp">
            {current ? (
              <>
                <h2>{current.name}</h2>
                <p className="sb">목록의 {rows.indexOf(current) + 1}번째 직급</p>
                <div className="fr" style={{ gridTemplateColumns: '70px 1fr', padding: 0 }}>
                  <label className="k" htmlFor="pos-name">
                    이름
                  </label>
                  <input
                    id="pos-name"
                    className="in"
                    maxLength={100}
                    value={name}
                    disabled={!canUpdate}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="ft">
                  {canDelete && (
                    <button
                      type="button"
                      className="lnk"
                      style={{ color: '#e03a3e' }}
                      disabled={busy || dirty}
                      onClick={remove}
                    >
                      삭제
                    </button>
                  )}
                  {canUpdate && (
                    <button
                      type="button"
                      className={`b p${!name.trim() || name.trim() === current.name || dirty ? ' off' : ''}`}
                      disabled={!name.trim() || name.trim() === current.name || dirty || busy}
                      onClick={rename}
                    >
                      이름 저장
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className="hint">왼쪽에서 직급을 고르면 이름을 바꾸거나 지울 수 있어요.</p>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
