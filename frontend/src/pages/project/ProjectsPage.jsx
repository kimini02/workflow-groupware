import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { projectApi } from '@/api/project';
import { useAuthStore } from '@/store/authStore';
import { MENU } from '@/lib/permissions';
import { getErrorMessage } from '@/lib/errors';
import { formatPeriod, shortName } from '@/lib/project';
import { ProjectFormModal } from '@/components/project/ProjectBits';
import { DtModal, DtPager, DtState, SearchIcon } from '@/components/detail/Dt';
import '@/pages/design/detail.css';

const TABS = [
  ['', '전체'],
  ['PROGRESS', '진행 중'],
  ['READY', '준비'],
  ['DONE', '완료'],
];
const STATUS_TAG = {
  PROGRESS: ['진행 중', 'bl'],
  READY: ['준비', ''],
  DONE: ['완료', 'gn'],
  HOLD: ['보류', 'or'],
};
const PAGE_SIZE = 10;

/** 프로젝트 목록 (P1): 모든 프로젝트 · 끝난 프로젝트(`?ended=1`) · 업무 추가 팝업(`?newTask=1`) */
export default function ProjectsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const me = useAuthStore((s) => s.user);
  const canCreate = useAuthStore((s) => s.can(MENU.PROJECT, 'C'));
  const ended = params.get('ended') === '1';
  const status = ended ? 'DONE' : (params.get('status') || '').toUpperCase();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(false);
  const [tick, setTick] = useState(0);
  const [creating, setCreating] = useState(false);
  const [pick, setPick] = useState('');
  const newTask = params.get('newTask') === '1';

  useEffect(() => setPage(0), [status, q]);

  useEffect(() => {
    let alive = true;
    setError(false);
    const id = setTimeout(() => {
      projectApi
        .list({ status: status || undefined, q: q.trim() || undefined, page, size: newTask ? 100 : PAGE_SIZE })
        .then((r) => alive && setResult(r))
        .catch((err) => alive && (getErrorMessage(err), setError(true)));
    }, 200);
    return () => {
      alive = false;
      clearTimeout(id);
    };
  }, [status, q, page, tick, newTask]);

  const rows = useMemo(() => result?.content || [], [result]);
  const info = result?.page;
  const setStatus = (value) => {
    const next = new URLSearchParams(params);
    next.delete('ended');
    if (value) next.set('status', value.toLowerCase());
    else next.delete('status');
    setParams(next);
  };
  const closeNewTask = () => {
    const next = new URLSearchParams(params);
    next.delete('newTask');
    setParams(next, { replace: true });
  };
  const choices = rows.filter((p) => p.status !== 'DONE');

  return (
    <div className="pg-Dt pg-root">
      <main className="main">
        <div className="tt">
          <h1>
            {ended ? '끝난 프로젝트' : '프로젝트'}
            <span>{info ? `${info.totalElements}개` : ''}</span>
          </h1>
          <div className="acts">
            <label className="sch">
              <SearchIcon />
              <input placeholder="이름 또는 키" value={q} onChange={(e) => setQ(e.target.value)} />
            </label>
            {canCreate && (
              <button type="button" className="b p" onClick={() => setCreating(true)}>
                프로젝트 등록
              </button>
            )}
          </div>
        </div>
        <div className="tabs">
          {TABS.map(([value, label]) => (
            <button key={value} type="button" className={status === value ? 'on' : ''} onClick={() => setStatus(value)}>
              {label}
            </button>
          ))}
        </div>
        <div className="tbl" style={{ '--cols': '70px minmax(0,1fr) 150px 180px 130px 72px' }}>
          <div className="tr th">
            <span>키</span>
            <span>프로젝트</span>
            <span>담당</span>
            <span>기간</span>
            <span>진행</span>
            <span className="r">상태</span>
          </div>
          <DtState
            loading={!result && !error}
            error={error}
            onRetry={() => setTick((n) => n + 1)}
            empty={result && rows.length === 0}
            emptyText={
              q || status
                ? '조건에 맞는 프로젝트가 없어요'
                : ended
                  ? '끝난 프로젝트가 없어요'
                  : '아직 참여한 프로젝트가 없어요'
            }
          >
            {rows.map((p) => {
              const [label, tone] = STATUS_TAG[p.status] || [p.status, ''];
              return (
                <div
                  key={p.id}
                  className="tr two hv"
                  role="link"
                  tabIndex={0}
                  onClick={() => navigate(`/projects/${p.id}/board`)}
                  onKeyDown={(e) => e.key === 'Enter' && navigate(`/projects/${p.id}/board`)}
                >
                  <span className="m">
                    <b>{p.key}</b>
                  </span>
                  <span className="ell">
                    <b>{p.title}</b>
                    <small>
                      완료 {p.doneCount} / 전체 {p.taskCount}
                      {p.overdueCount > 0 && <span style={{ color: '#e03a3e' }}> · 지연 {p.overdueCount}</span>}
                    </small>
                  </span>
                  <span className="pp">
                    <i>{shortName(p.leader?.name)}</i>
                    {p.leader?.name}
                  </span>
                  <span className="m">{formatPeriod(p)}</span>
                  <span>
                    <span className={`bar2${p.status === 'DONE' ? ' dn' : ''}`}>
                      <i style={{ width: `${p.progressPct}%`, display: 'block' }} />
                    </span>
                    <small style={{ display: 'block', marginTop: 4 }}>{p.progressPct}%</small>
                  </span>
                  <span className="r">
                    <em className={`tag ${tone}`}>{label}</em>
                  </span>
                </div>
              );
            })}
          </DtState>
        </div>
        {info && (
          <DtPager
            page={page}
            pages={info.totalPages}
            total={info.totalElements}
            from={page * PAGE_SIZE + 1}
            to={page * PAGE_SIZE + rows.length}
            onPage={setPage}
          />
        )}
      </main>

      {newTask && (
        <DtModal
          title="업무 추가"
          onClose={closeNewTask}
          footer={
            <>
              <button type="button" onClick={closeNewTask}>
                취소
              </button>
              <button
                type="button"
                className="p"
                disabled={!pick}
                onClick={() => navigate(`/projects/${pick}/board?newTask=1`)}
              >
                다음
              </button>
            </>
          }
        >
          <div className="fr" style={{ gridTemplateColumns: '80px 1fr' }}>
            <label className="k" htmlFor="nt-project">
              프로젝트
            </label>
            <select id="nt-project" className="in" value={pick} onChange={(e) => setPick(e.target.value)}>
              <option value="">업무를 넣을 프로젝트 고르기</option>
              {choices.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} · {p.title}
                </option>
              ))}
            </select>
          </div>
          {!result && <p>불러오는 중이에요.</p>}
          {result && choices.length === 0 && (
            <p>
              진행 중인 프로젝트가 없어요. <Link to="/projects">프로젝트 보기</Link>
            </p>
          )}
        </DtModal>
      )}

      <ProjectFormModal
        open={creating}
        me={me}
        onClose={() => setCreating(false)}
        onSaved={(p) => {
          setCreating(false);
          navigate(`/projects/${p.id}/board`);
        }}
      />
    </div>
  );
}
