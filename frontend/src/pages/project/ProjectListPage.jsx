import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FolderKanban } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { EmptyState, PageLoader } from '@/components/ui';
import ProjectShell from '@/components/project/ProjectShell';
import useProjectBoard from '@/components/project/useProjectBoard';
import '@/pages/design/ToneProjectList.css';

const STATUS = { TODO: ['할 일', '#b0b8c1'], DOING: ['진행 중', '#2456a0'], DONE: ['완료', '#2f9a50'] };
const SORTS = {
  due: ['마감 빠른 순', (a, b) => (a.endDate || '').localeCompare(b.endDate || '') || a.id - b.id],
  late: ['마감 늦은 순', (a, b) => (b.endDate || '').localeCompare(a.endDate || '') || a.id - b.id],
  key: ['번호 순', (a, b) => a.id - b.id],
};

/** 눈에 보이는 건 시안의 '상태: 전체 ▾' 칸, 실제로 고르는 건 그 위에 겹친 select */
function Dd({ label, value, options, onChange }) {
  const current = options.find(([v]) => v === value)?.[1] ?? '';
  return (
    <label className="dd" style={{ position: 'relative', cursor: 'pointer' }}>
      {label ? `${label}: ` : ''}
      {current} ▾
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label || '정렬'}
        style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }}
      >
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function ProjectListPage() {
  const { id } = useParams();
  const me = useAuthStore((s) => s.user);
  const { board, error } = useProjectBoard(id);
  const [mine, setMine] = useState(false);
  const [status, setStatus] = useState('all');
  const [who, setWho] = useState('all');
  const [sort, setSort] = useState('due');
  const [q, setQ] = useState('');
  const [showDone, setShowDone] = useState(false);

  const tasks = useMemo(() => (board ? board.columns.flatMap((c) => c.tasks) : []), [board]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return tasks
      .filter((t) => !mine || t.assignees.some((a) => a.id === me?.id))
      .filter((t) => status === 'all' || t.status === status)
      .filter((t) => who === 'all' || t.assignees.some((a) => String(a.id) === who))
      .filter((t) => !s || t.title.toLowerCase().includes(s) || t.key.toLowerCase().includes(s))
      .sort(SORTS[sort][1]);
  }, [tasks, mine, status, who, sort, q, me]);

  if (error && !board) return <EmptyState icon={FolderKanban} title="목록을 열 수 없습니다" description={error} />;
  if (!board) return <PageLoader />;

  const open = rows.filter((t) => t.status !== 'DONE');
  const done = rows.filter((t) => t.status === 'DONE');
  const shown = showDone || status === 'DONE' ? [...open, ...done] : open;
  const md = (d) => `${d.slice(5, 7)}/${d.slice(8, 10)}`;

  return (
    <ProjectShell scope="ToneProjectList" board={board} tab="list">
      <div className="fl">
        <div className="seg">
          <span className={mine ? '' : 'on'} onClick={() => setMine(false)} role="button" tabIndex={0}>
            전체 업무
          </span>
          <span className={mine ? 'on' : ''} onClick={() => setMine(true)} role="button" tabIndex={0}>
            내 업무
          </span>
        </div>
        <Dd
          label="상태"
          value={status}
          onChange={setStatus}
          options={[['all', '전체'], ...Object.entries(STATUS).map(([k, [name]]) => [k, name])]}
        />
        <Dd
          label="담당"
          value={who}
          onChange={setWho}
          options={[['all', '전체'], ...board.members.map((m) => [String(m.id), m.name])]}
        />
        <Dd value={sort} onChange={setSort} options={Object.entries(SORTS).map(([k, [name]]) => [k, name])} />
        <label className="sch">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="업무 이름, 번호로 찾기" aria-label="업무 검색" />
        </label>
      </div>
      <div className="tbl">
        <div className="tr th">
          <span>번호</span>
          <span>업무</span>
          <span>상태</span>
          <span>담당</span>
          <span>마감</span>
          <span>중요도</span>
        </div>
        {shown.map((t) => {
          const [label, color] = STATUS[t.status];
          const late = t.status !== 'DONE' && t.overdueDays > 0;
          return (
            <div className="tr" key={t.id}>
              <span className="k">{t.key}</span>
              <Link className="tt3" to={`/projects/${id}/board?taskId=${t.id}`}>
                {t.title}
              </Link>
              <span className="st">
                <i style={{ background: color }} />
                {label}
              </span>
              <span className="who">
                <span className="ppl">
                  {t.assignees.slice(0, 2).map((a) => (
                    <span key={a.id} className={a.id === me?.id ? 'me' : ''}>
                      {a.name.slice(0, 1)}
                    </span>
                  ))}
                </span>
                {t.assignees[0]?.name}
                {t.assignees.length > 1 ? ` 외 ${t.assignees.length - 1}` : ''}
              </span>
              {late ? (
                <span className="late">
                  {md(t.endDate)} · {t.overdueDays}일 지남
                </span>
              ) : (
                <span className="d">{md(t.endDate)}</span>
              )}
              {t.priority === 'HIGH' ? <span className="hi">높음</span> : <span className="lo" />}
            </div>
          );
        })}
        {!shown.length && <div className="more2">조건에 맞는 업무가 없습니다.</div>}
        {status !== 'DONE' && done.length > 0 && (
          <a
            className="more2"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setShowDone((v) => !v);
            }}
          >
            {showDone ? '완료 접기' : `완료 ${done.length}개 보기`} <span style={{ marginLeft: 4 }}>{showDone ? '▾' : '▸'}</span>
          </a>
        )}
      </div>
    </ProjectShell>
  );
}
