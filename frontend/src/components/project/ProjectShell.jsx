import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { projectExtraApi } from '@/api/projectExtra';
import { useAuthStore } from '@/store/authStore';
import { PROJECT_STATUS_META } from '@/lib/project';

const TABS = [
  ['board', '보드'],
  ['list', '목록'],
  ['roadmap', '로드맵'],
  ['meetings', '회의록'],
  ['files', '자료'],
];

/**
 * 프로젝트 화면 공통 머리 (시안 ⑦-6 ~): 경로 · 제목 · 기간/리더/진행/기한 지남 · 멤버 · 탭
 * scope: 화면 CSS 범위 이름(pg-Tone…). board: GET /projects/:id/board 응답.
 */
export default function ProjectShell({ scope, board, tab, extra, onMembers, children }) {
  const me = useAuthStore((s) => s.user);
  const [counts, setCounts] = useState(null);
  const { project, members } = board;

  useEffect(() => {
    let alive = true;
    projectExtraApi
      .summary(project.id)
      .then((r) => alive && setCounts(r))
      .catch(() => alive && setCounts(null));
    return () => {
      alive = false;
    };
  }, [project.id, extra]);

  const dot = (d) => d.replaceAll('-', '.');
  const status = PROJECT_STATUS_META[project.status]?.label || project.status;
  const count = { meetings: counts?.meetingCount, files: counts?.fileCount };

  return (
    <div className={`pg-${scope} pg-root`}>
      <main className="main">
        <div className="crumb">프로젝트 › 내가 속한 프로젝트</div>
        <div className="tt">
          <h1>{project.title}</h1>
          <span className="key">{project.key}</span>
          <span className="stt">
            <i />
            {status}
          </span>
        </div>
        <div className="info">
          <span>
            기간
            <b>
              {dot(project.startDate)} – {dot(project.endDate)}
            </b>
          </span>
          <span>
            리더<b>{project.leader?.name}</b>
          </span>
          <span className="pr">
            진행
            <b style={{ marginRight: '4px' }}>
              {project.doneCount} / {project.taskCount}
            </b>
            <span className="bar">
              <i style={{ width: `${project.progressPct}%` }} />
            </span>
          </span>
          {project.overdueCount > 0 && (
            <span>
              기한 지남<b style={{ color: '#e03a3e' }}>{project.overdueCount}</b>
            </span>
          )}
          <span
            style={{ marginLeft: 'auto', cursor: onMembers ? 'pointer' : undefined }}
            className="ppl"
            onClick={onMembers}
            title={onMembers ? '멤버 관리' : undefined}
          >
            {members.map((m) => (
              <span key={m.id} className={m.id === me?.id ? 'me' : ''} title={m.name}>
                {m.name.slice(0, 1)}
              </span>
            ))}
          </span>
        </div>
        <div className="ptab">
          {TABS.map(([key, label]) => (
            <Link key={key} className={key === tab ? 'on' : ''} to={`/projects/${project.id}/${key}`}>
              {label}
              {count[key] != null && <small>{count[key]}</small>}
            </Link>
          ))}
        </div>
        {children}
      </main>
    </div>
  );
}
