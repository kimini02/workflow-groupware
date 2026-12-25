import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FolderKanban } from 'lucide-react';
import { projectExtraApi } from '@/api/projectExtra';
import { getErrorMessage } from '@/lib/errors';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import ProjectShell from '@/components/project/ProjectShell';
import useProjectBoard from '@/components/project/useProjectBoard';
import '@/pages/design/ToneProjectFiles.css';

const KIND = { pdf: 'PDF', doc: 'DOC', img: 'IMG', xls: 'XLS', aud: 'M4A' };
const dotDate = (d) => `${d.slice(5, 7)}.${d.slice(8, 10)}`;

export default function ProjectFilesPage() {
  const { id } = useParams();
  const { board, error } = useProjectBoard(id);
  const [data, setData] = useState(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState('');
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [moreReports, setMoreReports] = useState(false);
  const [moreFiles, setMoreFiles] = useState(false);

  useEffect(() => {
    let alive = true;
    projectExtraApi
      .files(id)
      .then((r) => alive && setData(r))
      .catch((err) => {
        if (!alive) return;
        if (err?.response?.status === 404) setMissing(true);
        else setFailed(getErrorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, [id]);

  if (error && !board) return <EmptyState icon={FolderKanban} title="자료를 열 수 없습니다" description={error} />;
  if (!board) return <PageLoader />;

  let body;
  if (missing) body = <ComingSoon name="자료" />;
  else if (failed) body = <p style={{ color: '#8b95a1' }}>{failed}</p>;
  else if (!data) body = <PageLoader />;
  else {
    const s = q.trim().toLowerCase();
    const reports = data.reports.filter((r) => !s || r.title.toLowerCase().includes(s));
    const files = data.files.filter((f) => !s || f.name.toLowerCase().includes(s));
    const shownReports = moreReports ? reports : reports.slice(0, 3);
    const shownFiles = moreFiles ? files : files.slice(0, 6);
    body = (
      <>
        {tab !== 'file' && (
          <>
            <h3 className="h8">
              보고서 <small>{data.reports.length}</small>
            </h3>
            <div className="hd8">
              <span>제목</span>
              <span>상태</span>
              <span>작성</span>
              <span>날짜</span>
            </div>
            {shownReports.map((r) => (
              <Link key={r.id} className="r8" to={r.state === 'DRAFT' ? `/projects/${id}/reports/new` : `/projects/${id}/files`}>
                <span className="t8">{r.title}</span>
                <span className={`st8${r.state === 'DRAFT' ? ' d' : ''}`}>{r.state === 'DRAFT' ? '초안' : '올림'}</span>
                <span>{r.author}</span>
                <span>{dotDate(r.date)}</span>
              </Link>
            ))}
            {!reports.length && <p className="mr8">보고서가 없어요.</p>}
            {reports.length > 3 && (
              <a className="mr8" href="#" onClick={(e) => { e.preventDefault(); setMoreReports((v) => !v); }}>
                {moreReports ? '접기' : `보고서 ${reports.length - 3}개 더 보기`}
              </a>
            )}
          </>
        )}
        {tab !== 'report' && (
          <>
            <h3 className="h8">
              파일 <small>{data.files.length}</small>
              <em>업무와 회의록에 붙인 파일이 여기에 모여요</em>
            </h3>
            <div className="hd9">
              <span>이름</span>
              <span>붙인 곳</span>
              <span>올린 사람</span>
              <span>날짜</span>
              <span className="sz">크기</span>
            </div>
            {shownFiles.map((f) => (
              <div key={f.id} className="r9">
                <span className="t9">
                  <i className={`x9 ${f.kind}`}>{KIND[f.kind] || 'FILE'}</i>
                  {f.name}
                </span>
                {f.source.to ? (
                  <Link className="src9" to={f.source.to}>
                    {f.source.label}
                  </Link>
                ) : (
                  <Link className="src9" to={`/projects/${id}/board`}>
                    {f.source.label}
                  </Link>
                )}
                <span>{f.uploader}</span>
                <span>{dotDate(f.date)}</span>
                <span className="sz">{f.size}</span>
              </div>
            ))}
            {!files.length && <p className="mr8">파일이 없어요.</p>}
            {files.length > 6 && (
              <a className="mr8" href="#" onClick={(e) => { e.preventDefault(); setMoreFiles((v) => !v); }}>
                {moreFiles ? '접기' : `파일 ${files.length - 6}개 더 보기`}
              </a>
            )}
          </>
        )}
      </>
    );
  }

  return (
    <ProjectShell scope="ToneProjectFiles" board={board} tab="files">
      <div className="fl8">
        <div className="seg8">
          {[
            ['all', '전체'],
            ['report', `보고서 ${data?.reports.length ?? ''}`],
            ['file', `파일 ${data?.files.length ?? ''}`],
          ].map(([key, label]) => (
            <span key={key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>
              {label.trim()}
            </span>
          ))}
        </div>
        <label className="sr8">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="자료 이름으로 찾기" aria-label="자료 검색" />
        </label>
        <Link className="ai8" to={`/projects/${id}/reports/new`}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
          </svg>
          AI로 보고서 만들기
        </Link>
      </div>
      {body}
    </ProjectShell>
  );
}
