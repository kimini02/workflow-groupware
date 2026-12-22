import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, FolderKanban } from 'lucide-react';
import { boardApi } from '@/api/project';
import { useAuthStore } from '@/store/authStore';
import { TASK_STATUS_META, toParticle } from '@/lib/project';
import { getErrorCode, getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { Button, EmptyState, PageLoader } from '@/components/ui';
import { MembersModal, ProjectFormModal } from '@/components/project/ProjectBits';
import ProjectShell from '@/components/project/ProjectShell';
import TaskDrawer from '@/components/project/TaskDrawer';
import '@/pages/design/ToneProject.css';

/** 카드 한 장 (시안 ⑦-6): 번호 · 제목 · 마감 · 중요도 · 담당 */
function TaskCard({ task, meId, dragging, onOpen, onDragStart, onDragEnd, onDragOver }) {
  const done = task.status === 'DONE';
  const md = task.endDate
    ? `${Number(task.endDate.slice(5, 7)).toString().padStart(2, '0')}/${task.endDate.slice(8, 10)}`
    : '';
  const late = !done && task.overdueDays > 0;
  const due = done ? `${md} 완료` : late ? `${md} 마감 · ${task.overdueDays}일 지남` : `${md} 마감`;
  return (
    <div
      data-demo={task.status === 'TODO' && task.canMove ? 'board-card' : undefined}
      className={`cd${done ? ' done' : ''}`}
      draggable={task.canMove}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={onDragOver}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
      aria-label={`${task.key} ${task.title} 열기`}
      style={{ cursor: task.canMove ? 'grab' : 'pointer', opacity: dragging ? 0.4 : 1 }}
    >
      <div className="k">{task.key}</div>
      <h4>{task.title}</h4>
      <div className="ft2">
        <span className={late ? 'late' : ''}>{due}</span>
        {!done && task.priority === 'HIGH' && <span className="hi">높음</span>}
        <div className="ppl">
          {task.assignees.slice(0, 3).map((a) => (
            <span key={a.id} className={a.id === meId ? 'me' : ''} title={a.name}>
              {a.name.slice(0, 1)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const DropLine = () => (
  <div style={{ height: 4, borderRadius: 2, background: '#2456a0', margin: '0 0 8px' }} aria-hidden="true" />
);
const DONE_VISIBLE = 3;

export default function ProjectBoardPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const me = useAuthStore((s) => s.user);
  const [board, setBoard] = useState(null);
  const [error, setError] = useState('');
  const who = null;
  const [mine, setMine] = useState(false);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(searchParams.get('newTask') === '1');
  const [showAllDone, setShowAllDone] = useState(false);
  const [draft, setDraft] = useState('');
  const [drag, setDrag] = useState(null); // { id, status }
  const [over, setOver] = useState(null); // { status, index }
  const [editingProject, setEditingProject] = useState(false);
  const [editingMembers, setEditingMembers] = useState(false);
  const openTaskId = searchParams.get('taskId');

  const load = useCallback(
    () =>
      boardApi
        .board(id)
        .then((b) => {
          setBoard(b);
          setError('');
        })
        .catch((err) => setError(getErrorMessage(err))),
    [id],
  );
  useEffect(() => {
    load();
  }, [load]);
  // AI 패널이 업무를 만들거나 되돌렸을 때 보드를 다시 읽습니다.
  useEffect(() => {
    const onChanged = () => load();
    window.addEventListener('workflow:tasks-changed', onChanged);
    return () => window.removeEventListener('workflow:tasks-changed', onChanged);
  }, [load]);

  const filtered = Boolean(who || mine || q.trim());
  const matches = useCallback(
    (t) => {
      if (who && !t.assignees.some((a) => a.id === who)) return false;
      if (mine && !t.assignees.some((a) => a.id === me?.id)) return false;
      const s = q.trim().toLowerCase();
      return !s || t.title.toLowerCase().includes(s) || t.key.toLowerCase().includes(s);
    },
    [who, mine, q, me],
  );

  const columns = useMemo(
    () => (board?.columns || []).map((c) => ({ ...c, visible: c.tasks.filter(matches) })),
    [board, matches],
  );
  const allTasks = useMemo(() => columns.flatMap((c) => c.tasks), [columns]);

  /** 화면을 먼저 바꾸고(낙관적) 서버 결과로 맞춤. 409면 최신 카드로 바꿔 그리고 다시 불러옴 */
  const move = useCallback(
    async (task, status, afterTaskId) => {
      setBoard((b) => {
        const cols = b.columns.map((c) => ({ ...c, tasks: c.tasks.filter((t) => t.id !== task.id) }));
        const target = cols.find((c) => c.status === status);
        const at = afterTaskId == null ? 0 : target.tasks.findIndex((t) => t.id === afterTaskId) + 1;
        target.tasks.splice(at, 0, { ...task, status });
        return { ...b, columns: cols };
      });
      try {
        const res = await boardApi.move(task.id, { status, afterTaskId, version: task.version });
        setBoard((b) => ({
          ...b,
          project: { ...b.project, ...res.project },
          columns: b.columns.map((c) => ({ ...c, tasks: c.tasks.map((t) => (t.id === res.task.id ? res.task : t)) })),
        }));
        const label = TASK_STATUS_META[status].label;
        if (status !== task.status) toast.success(`${task.key}를 '${label}'${toParticle(label)} 옮겼습니다.`);
        return true;
      } catch (err) {
        toast.error(
          getErrorCode(err) === 'TASK_VERSION_CONFLICT'
            ? '다른 사람이 먼저 이 업무를 옮겼습니다. 보드를 최신으로 바꿨습니다.'
            : getErrorMessage(err),
        );
        load();
        return false;
      }
    },
    [load],
  );

  const visibleIn = (status) => columns.find((c) => c.status === status).visible.filter((t) => t.id !== drag?.id);

  const onCardDragOver = (status, index) => (e) => {
    if (!drag) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const next = { status, index: e.clientY < rect.top + rect.height / 2 ? index : index + 1 };
    if (over?.status !== next.status || over?.index !== next.index) setOver(next);
  };
  const onColumnDragOver = (status) => (e) => {
    if (!drag) return;
    e.preventDefault();
    if (e.target === e.currentTarget && (over?.status !== status || over?.index !== visibleIn(status).length)) {
      setOver({ status, index: visibleIn(status).length });
    }
  };
  const onDrop = (status) => (e) => {
    e.preventDefault();
    const task = allTasks.find((t) => t.id === drag?.id);
    const target = over?.status === status ? over : { status, index: visibleIn(status).length };
    setDrag(null);
    setOver(null);
    if (!task) return;
    const list = visibleIn(status);
    const afterTaskId = target.index > 0 ? list[target.index - 1].id : null;
    // 같은 자리에 놓으면 아무것도 하지 않음
    const full = columns.find((c) => c.status === status).tasks;
    const currentIndex = full.findIndex((t) => t.id === task.id);
    if (task.status === status && currentIndex >= 0) {
      const before = full[currentIndex - 1]?.id ?? null;
      if (before === afterTaskId) return;
    }
    move(task, status, afterTaskId);
  };

  /** 상세 패널의 상태 바꾸기: 그 열 맨 아래로 */
  const moveStatusFromDrawer = (task, status) => {
    const target = columns.find((c) => c.status === status).tasks.filter((t) => t.id !== task.id);
    const card = allTasks.find((t) => t.id === task.id) || task;
    return move({ ...card, version: task.version }, status, target.length ? target[target.length - 1].id : null);
  };

  const addTask = async () => {
    const title = draft.trim();
    if (!title) return;
    try {
      const created = await boardApi.createTask(id, { title, status: 'TODO' });
      setBoard((b) => ({
        ...b,
        project: {
          ...b.project,
          taskCount: b.project.taskCount + 1,
          progressPct: Math.floor((b.project.doneCount * 100) / (b.project.taskCount + 1)),
        },
        columns: b.columns.map((c) => (c.status === 'TODO' ? { ...c, tasks: [...c.tasks, created] } : c)),
      }));
      setDraft('');
      toast.success(`${created.key}를 추가했습니다. 카드를 눌러 담당자와 마감일을 정하세요.`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openTask = (taskId) =>
    setSearchParams((p) => {
      const next = new URLSearchParams(p);
      next.set('taskId', taskId);
      return next;
    });
  const closeTask = useCallback(
    () =>
      setSearchParams((p) => {
        const next = new URLSearchParams(p);
        next.delete('taskId');
        return next;
      }),
    [setSearchParams],
  );

  if (error && !board) {
    return (
      <EmptyState
        icon={FolderKanban}
        title="보드를 열 수 없습니다"
        description={error}
        action={
          <Link to="/projects">
            <Button variant="secondary" icon={ArrowLeft}>
              프로젝트 목록
            </Button>
          </Link>
        }
      />
    );
  }
  if (!board) return <PageLoader />;

  const { project, members, permissions } = board;

  return (
    <ProjectShell
      scope="ToneProject"
      board={board}
      tab="board"
      onMembers={permissions.canManage ? () => setEditingMembers(true) : undefined}
    >
      <div className="fl">
        <div className="seg">
          <span className={mine ? '' : 'on'} role="button" tabIndex={0} onClick={() => setMine(false)}>
            전체 업무
          </span>
          <span className={mine ? 'on' : ''} role="button" tabIndex={0} onClick={() => setMine(true)}>
            내 업무
          </span>
        </div>
        {permissions.canManage && (
          <span
            className="dd"
            role="button"
            tabIndex={0}
            onClick={() => setEditingProject(true)}
            style={{ cursor: 'pointer' }}
          >
            프로젝트 설정
          </span>
        )}
        <label className="sch">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="업무 이름, 번호로 찾기"
            aria-label="업무 검색"
          />
        </label>
      </div>
      <div className="kb">
        {columns.map((col) => {
          const meta = TASK_STATUS_META[col.status];
          const list = col.visible.filter((t) => t.id !== drag?.id);
          const isOver = drag && over?.status === col.status;
          const isDone = col.status === 'DONE';
          const ordered = isDone
            ? [...col.visible].sort((a, b) => (b.endDate || '').localeCompare(a.endDate || ''))
            : col.visible;
          const shown = isDone && !showAllDone && !filtered ? ordered.slice(0, DONE_VISIBLE) : ordered;
          return (
            <section
              key={col.status}
              className="col"
              aria-label={`${meta.label} ${col.visible.length}건`}
              onDragOver={onColumnDragOver(col.status)}
              onDrop={onDrop(col.status)}
              style={isOver ? { boxShadow: 'inset 0 0 0 2px #b6c9e8' } : undefined}
            >
              <div className="ch">
                <div>
                  {meta.label}
                  <span>{filtered ? `${col.visible.length} / ${col.tasks.length}` : col.tasks.length}</span>
                </div>
                {col.status === 'TODO' && permissions.canCreateTask && (
                  <a
                    href="#"
                    aria-label="업무 추가"
                    onClick={(e) => {
                      e.preventDefault();
                      setAdding(true);
                      setDraft('');
                    }}
                  >
                    +
                  </a>
                )}
              </div>

              {col.status === 'TODO' && adding && (
                <form
                  className="cd"
                  onSubmit={(e) => {
                    e.preventDefault();
                    addTask();
                  }}
                >
                  <input
                    autoFocus
                    value={draft}
                    maxLength={100}
                    aria-label="새 업무 제목"
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="업무 제목"
                    onKeyDown={(e) => e.key === 'Escape' && setAdding(false)}
                    style={{ width: '100%', border: 0, outline: 0, fontSize: 13.5, fontFamily: 'inherit' }}
                  />
                  <div className="ft2" style={{ justifyContent: 'flex-end' }}>
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setAdding(false);
                      }}
                    >
                      닫기
                    </a>
                    <button
                      type="submit"
                      disabled={!draft.trim()}
                      style={{ border: 0, background: 'none', color: '#2456a0', fontWeight: 700, cursor: 'pointer' }}
                    >
                      추가
                    </button>
                  </div>
                </form>
              )}

              {/* 끄는 카드는 제자리에 흐리게 남김 (끌기 시작할 때 DOM에서 빼면 브라우저가 끌기를 취소함). 놓을 위치 번호는 끄는 카드를 뺀 순서 */}
              {shown.map((t) => {
                const isDragged = drag?.id === t.id;
                const index = isDragged ? -1 : list.findIndex((x) => x.id === t.id);
                return (
                  <Fragment key={t.id}>
                    {isOver && over.index === index && <DropLine />}
                    <TaskCard
                      task={t}
                      meId={me?.id}
                      dragging={isDragged}
                      onOpen={() => openTask(t.id)}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', String(t.id));
                        setDrag({ id: t.id, status: t.status });
                      }}
                      onDragEnd={() => {
                        setDrag(null);
                        setOver(null);
                      }}
                      onDragOver={isDragged ? undefined : onCardDragOver(col.status, index)}
                    />
                  </Fragment>
                );
              })}
              {isOver && over.index === list.length && <DropLine />}
              {isDone && !filtered && ordered.length > DONE_VISIBLE && (
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowAllDone((v) => !v);
                  }}
                  style={{ display: 'block', padding: '4px 4px 2px', fontSize: 12.5, color: '#6b7684' }}
                >
                  {showAllDone ? '접기' : `완료 ${ordered.length - DONE_VISIBLE}개 더 보기`}
                </a>
              )}
              {col.visible.length === 0 && !(col.status === 'TODO' && adding) && (
                <p style={{ padding: '18px 4px', textAlign: 'center', fontSize: 12.5, color: '#8b95a1', margin: 0 }}>
                  {filtered ? '조건에 맞는 업무가 없습니다.' : meta.empty}
                </p>
              )}
            </section>
          );
        })}
      </div>

      {openTaskId && (
        <TaskDrawer
          taskId={openTaskId}
          members={members}
          onClose={closeTask}
          onMoveStatus={moveStatusFromDrawer}
          onChanged={load}
        />
      )}
      <ProjectFormModal
        open={editingProject}
        project={project}
        me={me}
        onClose={() => setEditingProject(false)}
        onSaved={() => {
          setEditingProject(false);
          load();
        }}
      />
      <MembersModal
        open={editingMembers}
        project={project}
        members={members}
        onClose={() => setEditingMembers(false)}
        onSaved={() => {
          setEditingMembers(false);
          load();
        }}
      />
    </ProjectShell>
  );
}
