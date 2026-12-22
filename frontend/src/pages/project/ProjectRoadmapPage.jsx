import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { FolderKanban } from 'lucide-react';
import { projectExtraApi } from '@/api/projectExtra';
import { useAuthStore } from '@/store/authStore';
import { todayLocal } from '@/lib/attendance';
import { getErrorMessage } from '@/lib/errors';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import ProjectShell from '@/components/project/ProjectShell';
import useProjectBoard from '@/components/project/useProjectBoard';
import '@/pages/design/ToneProjectRoadmap.css';

const DAY = 7.85; // 하루의 가로 길이(px)
const ROW = 52;
const TONES = {
  gray: ['#f0f2f4', '#8b95a1'],
  blue: ['#e6eef9', '#2456a0'],
  teal: ['#e1f2ef', '#14907e'],
  red: ['#fdeeee', '#e03a3e'],
  green: ['#e6f4e9', '#2f9a50'],
  sky: ['#e2f1fa', '#1c86bd'],
  navy: ['#e8ecf5', '#33508f'],
};
const days = (a, b) => Math.round((new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / 86400000);
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;

function Avatars({ list, meId }) {
  return (
    <div className="av">
      {list.slice(0, 2).map((a) => (
        <span key={a.id} className={a.id === meId ? 'me' : ''} title={a.name}>
          {a.name.slice(0, 1)}
        </span>
      ))}
    </div>
  );
}

export default function ProjectRoadmapPage() {
  const { id } = useParams();
  const me = useAuthStore((s) => s.user);
  const { board, error } = useProjectBoard(id);
  const [data, setData] = useState(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState('');
  const [open, setOpen] = useState(new Set());
  const [mine, setMine] = useState(false);
  const [q, setQ] = useState('');

  useEffect(() => {
    let alive = true;
    projectExtraApi
      .roadmap(id)
      .then((r) => {
        if (!alive) return;
        setData(r);
        setOpen(new Set(r.groups.filter((g) => g.defaultOpen).map((g) => g.id)));
      })
      .catch((err) => {
        if (!alive) return;
        if (err?.response?.status === 404) setMissing(true);
        else setFailed(getErrorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, [id]);

  const today = todayLocal();
  const layout = useMemo(() => {
    if (!data) return null;
    const s = q.trim().toLowerCase();
    const groups = data.groups.filter((g) => {
      const people = [...g.assignees, ...g.tasks.flatMap((t) => t.assignees)];
      if (mine && !people.some((a) => a.id === me?.id)) return false;
      return !s || g.name.toLowerCase().includes(s) || g.tasks.some((t) => t.title.toLowerCase().includes(s) || t.key.toLowerCase().includes(s));
    });
    const rows = [];
    groups.forEach((g) => {
      rows.push({ type: 'g', g });
      if (open.has(g.id)) g.tasks.forEach((t) => rows.push({ type: 't', g, t }));
    });
    return { rows };
  }, [data, open, mine, q, me]);

  if (error && !board) return <EmptyState icon={FolderKanban} title="로드맵을 열 수 없습니다" description={error} />;
  if (!board) return <PageLoader />;

  const toggle = (gid) =>
    setOpen((o) => {
      const next = new Set(o);
      if (next.has(gid)) next.delete(gid);
      else next.add(gid);
      return next;
    });

  let body;
  if (missing) body = <ComingSoon name="로드맵" />;
  else if (failed) body = <p className="none">{failed}</p>;
  else if (!data || !layout) body = <PageLoader />;
  else {
    const origin = data.start;
    const x = (d) => days(origin, d) * DAY;
    const width = (data.end ? days(origin, data.end) + 2 : 118) * DAY;
    const height = 40 + layout.rows.length * ROW + 10;
    // 달 칸
    const months = [];
    for (let d = new Date(`${origin.slice(0, 7)}-01T00:00:00Z`); d <= new Date(`${data.end}T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + 1)) {
      const first = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`;
      const next = new Date(d);
      next.setUTCMonth(next.getUTCMonth() + 1);
      const nextFirst = next.toISOString().slice(0, 10);
      const from = first < origin ? origin : first;
      months.push({ label: d.getUTCMonth() === 0 ? `${d.getUTCFullYear()}년 1월` : `${d.getUTCMonth() + 1}월`, left: x(from), width: Math.min(width, x(nextFirst)) - x(from) });
    }
    body = (
      <div className="rm" style={{ height: `${height}px` }}>
        <div className="lc">
          {layout.rows.map((r, i) =>
            r.type === 'g' ? (
              <div key={`g${r.g.id}`} className="ln g" style={{ top: `${40 + i * ROW}px`, cursor: 'pointer' }} onClick={() => toggle(r.g.id)}>
                <span className="car">{open.has(r.g.id) ? '▾' : '▸'}</span>
                <div>
                  {r.g.name}
                  {r.g.sub && <small>{r.g.sub}</small>}
                </div>
              </div>
            ) : (
              <div key={`t${r.t.key}`} className="ln t" style={{ top: `${40 + i * ROW}px` }}>
                {r.t.title}
                <small>{r.t.key}</small>
              </div>
            ),
          )}
        </div>
        <div className="tl" style={{ width: `${width}px` }}>
          {months.map((m, i) => (
            <div key={m.label + i} className="mb" style={{ left: `${m.left.toFixed(1)}px`, width: `${m.width.toFixed(1)}px`, background: i % 2 ? '#fff' : '#f8f9fb' }}>
              <span>{m.label}</span>
            </div>
          ))}
          {today >= origin && today <= data.end && (
            <>
              <div className="td" style={{ left: `${(x(today) - 1.1).toFixed(1)}px`, height: `${height - 24}px` }} />
              <div className="tdl" style={{ left: `${x(today).toFixed(1)}px` }}>
                오늘 {md(today).replace('/', '.')}
              </div>
            </>
          )}
          {layout.rows.map((r, i) => {
            const isG = r.type === 'g';
            const src = isG ? r.g : r.t;
            const [bg, line] = TONES[r.g.tone] || TONES.blue;
            const late = isG ? r.g.late : r.t.late;
            const left = x(src.start);
            const w = Math.max(18, (days(src.start, src.end) || 1) * DAY);
            const top = 40 + i * ROW + (isG ? 10 : 13);
            const h = isG ? 32 : 26;
            const doneAll = isG ? r.g.done === r.g.total : r.t.status === 'DONE';
            const text = isG
              ? doneAll
                ? `${r.g.done}/${r.g.total} 완료`
                : `${r.g.done}/${r.g.total} · ${md(r.g.end)} 마감`
              : '';
            const outText = late ? `${late}일 지남` : doneAll ? '완료' : `${md(src.end)} 마감`;
            const inside = isG && w >= 120 && !late;
            return (
              <div key={`b${i}`}>
                <div className="br" style={{ left: `${left.toFixed(1)}px`, top: `${top}px`, width: `${w.toFixed(1)}px`, height: `${h}px`, background: late ? TONES.red[0] : bg, borderLeftColor: late ? TONES.red[1] : line }}>
                  {inside && <em style={{ color: '#333d4b' }}>{text}</em>}
                  <Avatars list={src.assignees} meId={me?.id} />
                </div>
                {!inside && (
                  <div className="out" style={{ left: `${(left + w + 8).toFixed(1)}px`, top: `${top}px`, height: `${h}px` }}>
                    <em style={{ color: late ? '#e03a3e' : '#333d4b' }}>{outText}</em>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <ProjectShell scope="ToneProjectRoadmap" board={board} tab="roadmap">
      <div className="fl">
        <div className="seg">
          <span className={mine ? '' : 'on'} onClick={() => setMine(false)} role="button" tabIndex={0}>
            전체 업무
          </span>
          <span className={mine ? 'on' : ''} onClick={() => setMine(true)} role="button" tabIndex={0}>
            내 업무
          </span>
        </div>
        <label className="sch">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="업무 이름, 번호로 찾기" aria-label="업무 검색" />
        </label>
      </div>
      {body}
    </ProjectShell>
  );
}
