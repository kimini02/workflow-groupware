import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { edocApi } from '@/api/edoc';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import '@/pages/design/ToneDocSign.css';

const stop = (e) => e.preventDefault();
const SAMPLE =
  'M38 72c14-30 24-44 30-40s-10 40-4 44 18-26 26-28-2 22 6 24 16-22 24-22 0 18 8 18 20-14 30-16 6 10 14 10 22-8 40-12';
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const korDate = (d) => {
  const x = new Date(`${d}T00:00:00`);
  return `${x.getMonth() + 1}월 ${x.getDate()}일(${WD[x.getDay()]})`;
};
const left = (n) => (n < 0 ? `${-n}일 지남` : n === 0 ? '오늘 마감' : `${n}일 남음`);

/** 받은 문서함: 서명할 문서가 있으면 그 문서의 서명 화면으로, 없으면 안내 */
export function EdocInboxRedirect() {
  const [params] = useSearchParams();
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    let alive = true;
    edocApi
      .inbox()
      .then((list) => alive && setState({ list }))
      .catch((err) => alive && setState({ missing: err?.response?.status === 404, error: getErrorMessage(err) }));
    return () => {
      alive = false;
    };
  }, []);
  if (state.loading) return <PageLoader />;
  if (state.missing) return <ComingSoon name="전자문서" />;
  if (state.error) return <EmptyState title={state.error} />;
  const pool = params.get('all') ? state.list : state.list.filter((d) => d.status === 'PENDING');
  if (pool.length) return <Navigate to={`/edocs/${pool[0].id}/sign`} replace />;
  return <EmptyState title="서명할 문서가 없어요" description="인사팀이 문서를 보내면 여기에 나타나요." />;
}

/** 서명 화면 (시안 ⑦-11b): 왼쪽은 인사 정보가 채워진 원본, 오른쪽은 읽음 표시 · 서명 · 동의 */
export default function EdocSignPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doc, setDoc] = useState(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState('');
  const [tab, setTab] = useState('draw');
  const [paths, setPaths] = useState([SAMPLE]);
  const [agreed, setAgreed] = useState(true);
  const [busy, setBusy] = useState(false);
  const drawing = useRef(null);
  const padRef = useRef(null);
  const [live, setLive] = useState('');

  useEffect(() => {
    let alive = true;
    edocApi
      .received(id)
      .then((r) => alive && setDoc(r))
      .catch((err) => {
        if (!alive) return;
        if (err?.response?.status === 404 && !err?.response?.data?.code) setMissing(true);
        else setFailed(getErrorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, [id]);

  if (missing) return <ComingSoon name="전자문서" />;
  if (failed) return <EmptyState title={failed} />;
  if (!doc) return <PageLoader />;
  const v = doc.values;
  const signed = doc.status === 'SIGNED';

  const point = (e) => {
    const r = padRef.current.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * 300), Math.round(((e.clientY - r.top) / r.height) * 110)];
  };
  const down = (e) => {
    if (signed) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const [x, y] = point(e);
    drawing.current = `M${x} ${y}`;
    setLive(drawing.current);
    setPaths((p) => (p.length === 1 && p[0] === SAMPLE ? [] : p));
  };
  const move = (e) => {
    if (drawing.current == null) return;
    const [x, y] = point(e);
    drawing.current += ` L${x} ${y}`;
    setLive(drawing.current);
  };
  const up = () => {
    if (drawing.current == null) return;
    const d = drawing.current;
    drawing.current = null;
    setLive('');
    setPaths((p) => [...p, d]);
  };
  const clear = (e) => {
    e.preventDefault();
    setPaths([]);
  };
  const useSaved = () => {
    setTab('saved');
    setPaths([SAMPLE]);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy || signed) return;
    if (!paths.length) return toast.error('서명을 그려 주세요.');
    if (!agreed) return toast.error('계약 내용 확인에 동의해 주세요.');
    setBusy(true);
    try {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 110">${paths
        .map((d) => `<path d="${d}" fill="none" stroke="#191f28" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`)
        .join('')}</svg>`;
      await edocApi.sign(id, { signature: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`, agreed: true });
      toast.success('서명해서 인사팀에 보냈어요.');
      const next = await edocApi.inbox().catch(() => []);
      const rest = next.find((d) => d.status === 'PENDING' && String(d.id) !== String(id));
      navigate(rest ? `/edocs/${rest.id}/sign` : '/edocs/inbox', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pg-ToneDocSign pg-root">
      <main className="main">
        <Link className="bk9" to="/edocs/inbox">
          ‹ 서명할 문서
        </Link>
        <div className="hd9">
          <h1>{doc.title}</h1>
          <span className="st9">
            {signed ? '서명 완료' : `서명 전 · 마감 ${korDate(doc.due)} · ${left(doc.daysLeft)}`}
          </span>
        </div>
        <div className="mt9">
          {doc.from} · {korDate(doc.sentDate)} 보냄
        </div>
        <div className="cols9">
          <div className="vw9">
            <div className="tl9">
              <span className="fn9">
                <em>{doc.file.kind}</em>
                {doc.file.name}
              </span>
              <span className="pz9">
                ‹ <b>1</b> / {doc.file.pages} ›
              </span>
              <span className="pz9">− 100% +</span>
              <a href="#" onClick={stop}>
                원본 받기
              </a>
            </div>
            <div className="cv9">
              <div className="hw9">
                <h2>연 봉 계 약 서</h2>
                <p className="in9">
                  주식회사 플로우랩(이하 "갑"이라 한다)과 아래 근로자(이하 "을"이라 한다)는 2027년도 연봉에 관하여
                  다음과 같이 계약을 체결한다.
                </p>
                <table className="tb9x">
                  <tr>
                    <th rowSpan={2}>갑</th>
                    <th>회 사 명</th>
                    <td>주식회사 플로우랩</td>
                    <th>대 표 자</th>
                    <td>한 지 원</td>
                  </tr>
                  <tr>
                    <th>소 재 지</th>
                    <td colSpan={3}>서울특별시 성동구 성수이로 00, 5층</td>
                  </tr>
                  <tr>
                    <th rowSpan={2}>을</th>
                    <th>성&#12288;&#12288;명</th>
                    <td>
                      <mark>{v.name}</mark>
                    </td>
                    <th>사원번호</th>
                    <td>
                      <mark>{v.empNo}</mark>
                    </td>
                  </tr>
                  <tr>
                    <th>소&#12288;&#12288;속</th>
                    <td>
                      <mark>{v.dept}</mark>
                    </td>
                    <th>직&#12288;&#12288;급</th>
                    <td>
                      <mark>{v.position}</mark>
                    </td>
                  </tr>
                </table>
                <p className="ar9">
                  <b>제1조 (계약기간)</b> 본 계약의 기간은 2027년 1월 1일부터 2027년 12월 31일까지로 한다.
                </p>
                <p className="ar9">
                  <b>제2조 (연봉)</b> ① 을의 연봉은 아래와 같으며, 12개월로 나누어 매월 25일에 지급한다.
                </p>
                <table className="tb9x sm">
                  <tr>
                    <th>구&#12288;분</th>
                    <th>금&#12288;액</th>
                    <th>비&#12288;고</th>
                  </tr>
                  <tr>
                    <td>기본연봉</td>
                    <td className="r">
                      <mark>{v.base}</mark>
                    </td>
                    <td>월 3,200,000원</td>
                  </tr>
                  <tr>
                    <td>고정 연장근로수당</td>
                    <td className="r">
                      <mark>{v.overtime}</mark>
                    </td>
                    <td>월 10시간분</td>
                  </tr>
                  <tr>
                    <th>합&#12288;계</th>
                    <th className="r">
                      <mark>{v.total}</mark>
                    </th>
                    <th></th>
                  </tr>
                </table>
                <p className="ar9">
                  <b>제3조 (비밀유지)</b> 을은 본 계약의 내용을 제3자에게 누설하여서는 아니 된다.
                </p>
                <p className="dt9x">2026년 12월 &#12288;일</p>
                <table className="tb9x sg">
                  <tr>
                    <th>갑</th>
                    <td>
                      주식회사 플로우랩 대표이사 한 지 원 <span className="seal9">印</span>
                    </td>
                  </tr>
                  <tr>
                    <th>을</th>
                    <td>
                      성명 : <mark>{v.name}</mark> <span className="sp9">서명 칸</span>
                    </td>
                  </tr>
                </table>
              </div>
            </div>
            <div className="pgn9">
              <mark>파란 칸</mark>은 인사 정보로 채운 곳이에요 · 문서 모양은 인사팀이 올린 원본 그대로예요
            </div>
          </div>
          <aside className="sd9">
            <div className="ck9">
              <span className="ok">✓</span>
              <div>
                <b>끝까지 읽었어요</b>
                <small>{doc.read.text}</small>
              </div>
            </div>
            <h3>서명</h3>
            <div className="tb9">
              <span className={tab === 'draw' ? 'on' : ''} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => setTab('draw')}>
                직접 그리기
              </span>
              <span className={tab === 'saved' ? 'on' : ''} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={useSaved}>
                저장한 서명
              </span>
            </div>
            <div className="pad9">
              <svg
                ref={padRef}
                viewBox="0 0 300 110"
                style={{ touchAction: 'none', cursor: signed ? 'default' : 'crosshair', width: '100%', height: '100%' }}
                onPointerDown={down}
                onPointerMove={move}
                onPointerUp={up}
                onPointerLeave={up}
              >
                {paths.map((d, i) => (
                  <path key={i} d={d} fill="none" stroke="#191f28" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                ))}
                {live && <path d={live} fill="none" stroke="#191f28" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}
              </svg>
              <a href="#" onClick={clear}>
                지우기
              </a>
            </div>
            <label className="cb9" style={{ cursor: 'pointer' }} onClick={(e) => { e.preventDefault(); setAgreed((a) => !a); }}>
              <span className="box9" style={agreed ? undefined : { background: '#fff', color: 'transparent', boxShadow: 'inset 0 0 0 1.5px #c9d0d8' }}>
                ✓
              </span>
              계약 내용을 확인했고 이 서명을 쓰는 데 동의해요
            </label>
            <a
              className="sb9"
              href="#"
              onClick={submit}
              style={signed || busy ? { opacity: 0.5, pointerEvents: 'none' } : undefined}
            >
              {signed ? '서명을 마쳤어요' : '서명하고 보내기'}
            </a>
            <p className="nt9">보내면 인사팀에 알림이 가요. 서명한 문서는 받은 문서 전체에 PDF로 보관돼요.</p>
            <div className="qa9">
              <span>내용이 다른가요?</span>
              <Link to="/chat">인사팀에 묻기</Link>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
