import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FolderKanban } from 'lucide-react';
import { projectExtraApi } from '@/api/projectExtra';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import ProjectShell from '@/components/project/ProjectShell';
import useProjectBoard from '@/components/project/useProjectBoard';
import '@/pages/design/ToneWeeklyReport.css';

/** 한 줄 입력 — 글을 고치면 바로 초안에 반영됩니다. */
function LineInput({ value, onChange, label }) {
  return <input className="in7" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} />;
}

/** 글 한 덩어리 입력(여러 줄) */
function Area({ value, onChange, placeholder, label, className = '' }) {
  return (
    <textarea
      className={`ta ta7 ${className}`}
      value={value}
      placeholder={placeholder}
      aria-label={label}
      rows={Math.max(1, Math.ceil((value || '').length / 52))}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

function ListSection({ title, items, onChange, empty, edit }) {
  return (
    <section className={edit ? 'edit7' : undefined}>
      <h3>{title}</h3>
      {items.length ? (
        <ul className="ls7">
          {items.map((it, i) => (
            <li key={`${it.key}-${i}`}>
              <LineInput
                label={`${title} ${i + 1}`}
                value={it.text}
                onChange={(text) => onChange(items.map((x, k) => (k === i ? { ...x, text } : x)))}
              />
              <Link className="tk7" to={it.to}>
                {it.key}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="ta ph7">{empty}</div>
      )}
    </section>
  );
}

export default function WeeklyReportPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { board, error } = useProjectBoard(id);
  const [doc, setDoc] = useState(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setDoc(null);
    return projectExtraApi
      .reportDraft(id)
      .then(setDoc)
      .catch((err) => {
        if (err?.response?.status === 404) setMissing(true);
        else setFailed(getErrorMessage(err));
      });
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  if (error && !board) return <EmptyState icon={FolderKanban} title="보고서를 열 수 없습니다" description={error} />;
  if (!board) return <PageLoader />;

  const set = (key) => (value) => setDoc((d) => ({ ...d, [key]: value }));
  const publish = async () => {
    setBusy(true);
    try {
      await projectExtraApi.publishReport(id, {
        range: doc.rangeShort,
        headline: doc.headline,
        lastWeek: doc.lastWeek,
        late: doc.late,
        thisWeek: doc.thisWeek,
        help: doc.help,
      });
      toast.success('주간 보고서를 올렸어요.');
      navigate(`/projects/${id}/files`);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBusy(false);
    }
  };

  let body;
  if (missing) body = <ComingSoon name="주간 보고서" />;
  else if (failed) body = <p style={{ color: '#8b95a1' }}>{failed}</p>;
  else if (!doc) body = <PageLoader />;
  else {
    body = (
      <>
        <div className="rh">
          <div>
            <Link className="bk7" to={`/projects/${id}/files`}>
              ‹ 자료
            </Link>
            <h1>
              주간 보고서 <span className="dr7">AI 초안 · 올리기 전</span>
            </h1>
            <div className="rm">지난주 {doc.range} · 업무 기록과 회의록에서 만들었어요</div>
          </div>
          <div className="acts7">
            <Link className="cn7" to={`/projects/${id}/files`}>
              초안 버리기
            </Link>
            <button type="button" className="go7" onClick={publish} disabled={busy}>
              보고서 올리기
            </button>
          </div>
        </div>
        <div className="rb">
          <article className="doc">
            <div className="sum7">
              <div>
                <small>지난주 완료</small>
                <b>{doc.counts.done}</b>
              </div>
              <div>
                <small>진행 중</small>
                <b>{doc.counts.doing}</b>
              </div>
              <div>
                <small>기한 지남</small>
                <b className={doc.counts.late ? 'r' : ''}>{doc.counts.late}</b>
              </div>
              <div>
                <small>전체 진행</small>
                <b>{doc.counts.progress}</b>
              </div>
            </div>
            <section>
              <h3>한 줄 요약</h3>
              <Area label="한 줄 요약" value={doc.headline} onChange={set('headline')} placeholder="이번 주 한 줄 요약을 적어 주세요." />
            </section>
            <ListSection title="지난주 한 일" items={doc.lastWeek} onChange={set('lastWeek')} empty="지난주에 끝낸 일이 없어요." />
            <ListSection title="늦어지는 일" items={doc.late} onChange={set('late')} empty="늦어지는 일이 없어요." edit />
            <ListSection title="이번 주 할 일" items={doc.thisWeek} onChange={set('thisWeek')} empty="이번 주에 마감하는 일이 없어요." />
            <section>
              <h3>도움이 필요한 것</h3>
              <Area
                label="도움이 필요한 것"
                className="ph7"
                value={doc.help}
                onChange={set('help')}
                placeholder="AI가 찾지 못했어요. 필요하면 직접 적어 주세요."
              />
            </section>
          </article>
          <aside className="opt7">
            <h3>올리기 설정</h3>
            <dl>
              <dt>공개</dt>
              <dd>
                <span className="sel7">{doc.visibility} ▾</span>
              </dd>
              <dt>알림</dt>
              <dd>
                <span className="sel7">{doc.notify ? `${doc.notify.name} ${doc.notify.title}`.trim() : '받는 사람 없음'} ▾</span>
              </dd>
              <dt>기간</dt>
              <dd>
                <span className="sel7">지난주 ▾</span>
              </dd>
            </dl>
            <div className="re7">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
              </svg>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  load();
                }}
              >
                AI로 다시 만들기
              </a>
            </div>
            <p className="nt7">숫자와 업무는 WorkFlow 기록 그대로예요. 문장은 고칠 수 있어요.</p>
          </aside>
        </div>
      </>
    );
  }

  return (
    <ProjectShell scope="ToneWeeklyReport" board={board} tab="files">
      {body}
    </ProjectShell>
  );
}
