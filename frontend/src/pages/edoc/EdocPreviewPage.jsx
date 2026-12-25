import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { edocApi } from '@/api/edoc';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import { clearSendState, loadSendState, payOf, saveSendState, won } from './sendDraft';
import '@/pages/design/ToneDocPreview.css';

const stop = (e) => e.preventDefault();
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const fmtDay = (iso) => {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  return `${d.getMonth() + 1}월 ${d.getDate()}일(${WD[d.getDay()]})`;
};

/** 미리보기 (시안 ⑦-11e): 받는 사람 한 명씩 눌러 채워진 값과 빈 칸을 확인 */
export default function EdocPreviewPage() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState('');
  const [st, setSt] = useState(() => loadSendState());
  const [idx, setIdx] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    edocApi
      .sendDraft()
      .then((r) => alive && setDraft(r))
      .catch((err) => {
        if (!alive) return;
        if (err?.response?.status === 404 && !err?.response?.data?.code) setMissing(true);
        else setFailed(getErrorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, []);

  if (missing) return <ComingSoon name="미리보기" />;
  if (failed) return <EmptyState title={failed} />;
  if (!draft) return <PageLoader />;

  // 월 기본급을 아직 안 정했으면 시안처럼 '인사 정보'로 보여 줍니다(보내기 화면에서 바꿀 수 있음).
  const eff = st.payMode ? st : { ...st, payMode: 'HR' };
  const people = draft.people;
  const p = people[idx];
  const pay = payOf(p, eff);
  const blanks = people.filter((x) => payOf(x, eff).value == null);
  const later = st.mode !== 'NOW';
  const dueAt = st.dueAt || draft.dueAt;

  const fill = (person, docOnly) => {
    const raw = window.prompt(`${person.name}의 월 기본급(원)을 적어 주세요.`, '');
    const n = Number(String(raw || '').replace(/[^0-9]/g, ''));
    if (!n) return;
    setSt(saveSendState({ pays: { ...(st.pays || {}), [person.name]: n }, payMode: st.payMode || 'HR' }));
    toast.success(docOnly ? '이 문서에만 넣었어요.' : '인사 정보에 입력했어요.');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy || blanks.length) return;
    setBusy(true);
    try {
      await edocApi.send({ mode: st.mode || 'LATER', sendAt: st.sendAt || draft.sendAt, dueAt, payMode: eff.payMode, pays: st.pays || {} });
      clearSendState();
      toast.success(later ? `${people.length}명에게 보낼 예약을 마쳤어요.` : `${people.length}명에게 보냈어요.`);
      navigate('/edocs', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pg-ToneDocPreview pg-root">
      <main className="main">
        <Link className="bk" to="/edocs/send">
          ‹ 문서 보내기
        </Link>
        <div className="hh">
          <h1>미리보기</h1>
          <span>{draft.title} · 받는 사람이 보게 될 모습이에요</span>
        </div>
        <div className="cols">
          <div className="vw">
            <div className="tl">
              <span className="who">
                {p.name}
                <span>{p.dept}</span>
              </span>
              <span>
                <span role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => setIdx((i) => (i + people.length - 1) % people.length)}>‹</span>{' '}
                <b>{idx + 1}</b> / {people.length}명{' '}
                <span role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => setIdx((i) => (i + 1) % people.length)}>›</span>
              </span>
              <span>− 100% +</span>
            </div>
            <div className="cv">
              <div className="hw">
                <h2>근 로 계 약 서</h2>
                <p className="in">
                  주식회사 플로우랩(이하 "갑"이라 한다)과 아래 근로자(이하 "을"이라 한다)는 다음과 같이 근로계약을
                  체결한다.
                </p>
                <table className="tx">
                  <tr>
                    <th>성&#12288;&#12288;명</th>
                    <td>
                      <mark>{p.name}</mark>
                    </td>
                    <th>사원번호</th>
                    <td>
                      <mark>{p.empNo}</mark>
                    </td>
                  </tr>
                  <tr>
                    <th>소&#12288;&#12288;속</th>
                    <td colSpan={3}>
                      <mark>{p.dept}</mark>
                    </td>
                  </tr>
                </table>
                <p className="ar">
                  <b>1. 계약기간</b> : <mark>2027년 1월 1일 ~ 2027년 6월 30일</mark> (기간의 정함이 있는 근로계약)
                </p>
                <p className="ar">
                  <b>2. 근무장소</b> : 서울특별시 성동구 성수이로 00, 5층 (본사)
                </p>
                <p className="ar">
                  <b>3. 근로시간</b> : 09:00 ~ 18:00 (휴게시간 12:00 ~ 13:00), 주 5일 근무
                </p>
                <p className="ar">
                  <b>4. 임&#12288;&#12288;금</b> : 월 기본급 {pay.value == null ? <mark className="emp">{'\u3000'.repeat(5)}</mark> : <mark>{pay.value.toLocaleString('ko-KR')}</mark>} 원, 매월 25일 을 명의 계좌로 지급
                </p>
                <p className="ar">
                  <b>5. 연차휴가</b> : 근로기준법에서 정하는 바에 따라 부여한다.
                </p>
                <p className="ar">
                  <b>6. 기&#12288;&#12288;타</b> : 이 계약에 정함이 없는 사항은 근로기준법 및 회사 취업규칙에 따른다.
                </p>
                <p className="dt">2026년 12월 &#12288;일</p>
                <table className="tx sg">
                  <tr>
                    <th>갑</th>
                    <td>
                      주식회사 플로우랩 대표이사 한 지 원 <span className="seal">印</span>
                    </td>
                  </tr>
                  <tr>
                    <th>을</th>
                    <td>
                      성명 : <mark>{p.name}</mark> <span className="sp">서명 칸</span>
                    </td>
                  </tr>
                </table>
              </div>
            </div>
            <div className="cap">파란 글자가 {p.name}에게 채워진 값이에요. 이 미리보기는 받는 사람에게 보내지 않아요.</div>
          </div>
          <aside className="sd">
            <h3>받는 사람 {people.length}명</h3>
            <p className="sub">한 명씩 눌러서 채워진 값을 확인해요</p>
            {people.map((x, i) => {
              const empty = payOf(x, eff).value == null;
              return (
                <div className={`p${i === idx ? ' on' : ''}`} key={x.name} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => setIdx(i)}>
                  <div>
                    <b>{x.name}</b>
                    <small>{x.dept}</small>
                  </div>
                  <span className={empty ? 'no' : 'ok'}>{empty ? '빈 칸 1' : '다 채움'}</span>
                </div>
              );
            })}
            <div className="vh">{p.name}에게 들어갈 값</div>
            <div className="kv">
              <span className="k">성명</span>
              <span>{p.name}</span>
              <span className="k">사원번호</span>
              <span>{p.empNo}</span>
              <span className="k">소속</span>
              <span>{p.dept}</span>
              <span className="k">계약기간</span>
              <span>
                2027.01.01 ~ 06.30<small>모두 같게</small>
              </span>
              <span className="k">월 기본급</span>
              <span>
                {pay.value == null ? '비어 있어요' : won(pay.value)}
                <small>{pay.hint}</small>
              </span>
            </div>
            {blanks[0] && (
              <div className="fix">
                <b>{blanks[0].name}의 월 기본급이 비어 있어요</b>
                <p>인사 정보에 월 기본급이 없어요. 채우지 않으면 계약서에 빈칸으로 가요.</p>
                <div className="ln">
                  <a href="#" onClick={(e) => { stop(e); fill(blanks[0], false); }}>
                    인사 정보에 입력
                  </a>
                  <a href="#" onClick={(e) => { stop(e); fill(blanks[0], true); }}>
                    이 문서에만 입력
                  </a>
                </div>
              </div>
            )}
            <div className="bt">
              <Link className="o" to="/edocs/send">
                돌아가기
              </Link>
              <a className="p2" href="#" onClick={submit} style={blanks.length ? undefined : { background: '#2456a0', color: '#fff' }}>
                {people.length}명에게 {later ? '예약하기' : '보내기'}
              </a>
            </div>
            <p className="bn">{blanks.length ? '빈 칸을 채우면 예약할 수 있어요' : `${fmtDay(dueAt)}까지 서명을 받아요`}</p>
          </aside>
        </div>
      </main>
    </div>
  );
}
