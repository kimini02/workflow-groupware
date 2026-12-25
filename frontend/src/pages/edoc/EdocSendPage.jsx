import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { edocApi } from '@/api/edoc';
import { getErrorMessage } from '@/lib/errors';
import { toast } from '@/lib/toast';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import { clearSendState, loadSendState, payOf, saveSendState } from './sendDraft';
import '@/pages/design/ToneDocSend.css';

const stop = (e) => e.preventDefault();
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const fmtDay = (iso) => {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  return `${d.getMonth() + 1}월 ${d.getDate()}일(${WD[d.getDay()]})`;
};
const fmtAt = (iso) => `${fmtDay(iso)} ${iso.slice(11, 16)}`;

/** 선택 칸: 겉모양은 시안 그대로, 눌렀을 때만 브라우저 선택창을 겹쳐 씁니다. */
function Pick({ className = 'sel', children, ...rest }) {
  return (
    <span className={className} style={{ position: 'relative' }}>
      {children}
      {rest.select ? (
        <select
          aria-label={rest['aria-label']}
          value={rest.value}
          onChange={(e) => rest.onChange(e.target.value)}
          style={{ position: 'absolute', inset: 0, width: '100%', opacity: 0, cursor: 'pointer' }}
        >
          {rest.options}
        </select>
      ) : (
        <input
          aria-label={rest['aria-label']}
          type={rest.type}
          value={rest.value}
          onChange={(e) => rest.onChange(e.target.value)}
          style={{ position: 'absolute', inset: 0, width: '100%', opacity: 0, cursor: 'pointer' }}
        />
      )}
    </span>
  );
}

/** 문서 보내기 (시안 ⑦-11c): 원본에서 AI가 찾은 칸 · 받는 사람 · 보낼 때 */
export default function EdocSendPage() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState(null);
  const [missing, setMissing] = useState(false);
  const [failed, setFailed] = useState('');
  const [st, setSt] = useState(() => loadSendState());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    edocApi
      .sendDraft()
      .then((r) => {
        if (!alive) return;
        setDraft(r);
        setSt((cur) => ({ mode: 'LATER', sendAt: r.sendAt, dueAt: r.dueAt, ...cur }));
      })
      .catch((err) => {
        if (!alive) return;
        if (err?.response?.status === 404 && !err?.response?.data?.code) setMissing(true);
        else setFailed(getErrorMessage(err));
      });
    return () => {
      alive = false;
    };
  }, []);

  if (missing) return <ComingSoon name="문서 보내기" />;
  if (failed) return <EmptyState title={failed} />;
  if (!draft) return <PageLoader />;

  const set = (patch) => setSt((cur) => saveSendState({ ...cur, ...patch }));
  const later = st.mode !== 'NOW';
  const blank = draft.people.filter((p) => payOf(p, st).value == null).length;
  const ready = Boolean(st.payMode);
  const payOpt = draft.payOptions.find((o) => o.key === st.payMode);
  const fix = draft.fields.find((f) => f.ask);

  const choosePay = (key) => {
    if (key === 'SAME') {
      const raw = window.prompt('모두에게 똑같이 넣을 월 기본급(원)을 적어 주세요.', st.samePay || '2900000');
      const n = Number(String(raw || '').replace(/[^0-9]/g, ''));
      if (!n) return;
      set({ payMode: key, samePay: n });
      return;
    }
    set({ payMode: key });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (!ready) return toast.error('5번 칸을 어디서 가져올지 먼저 정해 주세요.');
    if (blank > 0) return toast.error(`월 기본급이 빈 사람이 ${blank}명 있어요. 미리보기에서 채워 주세요.`);
    setBusy(true);
    try {
      await edocApi.send({ mode: st.mode, sendAt: st.sendAt, dueAt: st.dueAt, payMode: st.payMode, pays: st.pays || {} });
      clearSendState();
      toast.success(later ? `${draft.people.length}명에게 보낼 예약을 마쳤어요.` : `${draft.people.length}명에게 보냈어요.`);
      navigate('/edocs', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="pg-ToneDocSend pg-root">
      <main className="main">
        <Link className="bk" to="/edocs">
          ‹ 보낸 문서
        </Link>
        <div className="hh">
          <h1>문서 보내기</h1>
          <span>원본을 올리면 사람마다 채울 칸을 찾아 드려요</span>
        </div>
        <div className="cols">
          <div className="vw">
            <div className="tl">
              <span className="fn">
                <em>{draft.file.kind}</em>
                {draft.file.name}
              </span>
              <span>
                ‹ <b>1</b> / {draft.file.pages} ›
              </span>
              <span>− 100% +</span>
              <a href="#" onClick={stop}>
                다시 올리기
              </a>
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
                      <span className="fd">
                        <i>1</i>이름
                      </span>
                    </td>
                    <th>사원번호</th>
                    <td>
                      <span className="fd">
                        <i>2</i>사원번호
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <th>소&#12288;&#12288;속</th>
                    <td colSpan={3}>
                      <span className="fd">
                        <i>3</i>부서
                      </span>
                    </td>
                  </tr>
                </table>
                <p className="ar">
                  <b>1. 계약기간</b> :{' '}
                  <span className="fd">
                    <i>4</i>계약기간
                  </span>{' '}
                  (기간의 정함이 있는 근로계약)
                </p>
                <p className="ar">
                  <b>2. 근무장소</b> : 서울특별시 성동구 성수이로 00, 5층 (본사)
                </p>
                <p className="ar">
                  <b>3. 근로시간</b> : 09:00 ~ 18:00 (휴게시간 12:00 ~ 13:00), 주 5일 근무
                </p>
                <p className="ar">
                  <b>4. 임&#12288;&#12288;금</b> : 월 기본급{' '}
                  <span className={`fd${payOpt ? '' : ' ask'}`}>
                    <i>5</i>금액
                  </span>{' '}
                  원, 매월 25일 을 명의 계좌로 지급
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
                      성명 :{' '}
                      <span className="fd" style={{ marginRight: '118px' }}>
                        <i>1</i>이름
                      </span>
                      <span className="fd sgn">
                        <i>6</i>서명 칸
                      </span>
                    </td>
                  </tr>
                </table>
              </div>
            </div>
            <div className="cap">
              <span className="nm">1</span>점선 칸은 보낼 때 사람마다 채워져요 · 칸 밖의 글과 표는 원본 그대로 가요
            </div>
          </div>
          <aside className="sd">
            <section>
              <div className="sh">
                <span className="st ok">✓</span>
                <h3>원본</h3>
                <a href="#" onClick={stop}>
                  다시 올리기
                </a>
              </div>
              <div className="fl">
                <b>{draft.file.name}</b>
                <small>
                  {draft.file.pages}쪽 · {draft.file.size}
                </small>
              </div>
              <label className="cb" style={{ cursor: 'pointer' }} onClick={(e) => { e.preventDefault(); set({ saveForm: st.saveForm === false }); }}>
                <span className="bx" style={st.saveForm === false ? { background: '#fff', color: 'transparent', boxShadow: 'inset 0 0 0 1.5px #c9d0d8' } : undefined}>✓</span>문서 양식에 저장해서 다음에도 쓰기
              </label>
            </section>
            <section>
              <div className="sh">
                <span className="st">2</span>
                <h3>채울 칸</h3>
                <span>{draft.fields.length}곳</span>
              </div>
              <p className="ai">
                AI가 원본에서 <b>{draft.fields.length}곳</b>을 찾았어요. 맞는지 확인해 주세요.
              </p>
              {draft.fields.map((f) => {
                const isAsk = Boolean(f.ask);
                const chosen = isAsk && payOpt;
                return (
                  <div className="fr" key={f.n}>
                    <span className={`nm${isAsk && !chosen ? ' g' : ''}`}>{f.n}</span>
                    <span className="k">{f.label}</span>
                    {isAsk ? (
                      <Pick
                        className={`sel${chosen ? '' : ' ask'}`}
                        select
                        aria-label="월 기본급을 가져올 곳"
                        value={st.payMode || ''}
                        onChange={choosePay}
                        options={[
                          <option key="" value="" disabled>
                            고르세요
                          </option>,
                          ...draft.payOptions.map((o) => (
                            <option key={o.key} value={o.key}>
                              {o.label}
                            </option>
                          )),
                        ]}
                      >
                        {chosen ? (
                          <>
                            {payOpt.label}
                            <small>{st.payMode === 'SAME' ? `${Number(st.samePay).toLocaleString('ko-KR')}원` : payOpt.hint}</small>
                          </>
                        ) : (
                          <>
                            고르세요 <small>{f.hint}</small>
                          </>
                        )}
                      </Pick>
                    ) : (
                      <span className="sel">
                        {f.source} <small>{f.hint}</small>
                      </span>
                    )}
                    {isAsk && !chosen && <span className="qn">{f.ask}</span>}
                  </div>
                );
              })}
              <div className="ad">
                <span>사람마다 다른 값은 엑셀로 올려도 돼요</span>
                <a href="#" onClick={stop}>
                  + 칸 추가
                </a>
              </div>
            </section>
            <section>
              <div className="sh">
                <span className="st">3</span>
                <h3>받는 사람</h3>
                <span>{draft.people.length}명</span>
                <a href="#" onClick={stop}>
                  직접 고르기
                </a>
              </div>
              <div className="fi">
                <span className="chip">{draft.rule}</span>
              </div>
              <div className="ppl">
                {draft.people.map((p) => (
                  <span key={p.name}>
                    {p.name}
                    <small>{p.dept}</small>
                  </span>
                ))}
              </div>
            </section>
            <section>
              <div className="sh">
                <span className="st">4</span>
                <h3>보낼 때</h3>
              </div>
              <div className="sg2">
                <span className={later ? '' : 'on'} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => set({ mode: 'NOW' })}>
                  지금 보내기
                </span>
                <span className={later ? 'on' : ''} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => set({ mode: 'LATER' })}>
                  예약하기
                </span>
              </div>
              <div className="kv">
                <span className="k">보내는 때</span>
                {later ? (
                  <Pick className="sel" type="datetime-local" aria-label="보내는 때" value={st.sendAt} onChange={(v) => v && set({ sendAt: v })}>
                    {fmtAt(st.sendAt)}
                  </Pick>
                ) : (
                  <span className="sel">지금 바로</span>
                )}
                <span className="k">서명 마감</span>
                <Pick className="sel" type="date" aria-label="서명 마감" value={st.dueAt} onChange={(v) => v && set({ dueAt: v })}>
                  {fmtDay(st.dueAt)}
                </Pick>
              </div>
              <p className="nt">마감 하루 전에 서명 안 한 사람에게 한 번 더 알려요.</p>
            </section>
            <div className="bt">
              <Link className="o" to="/edocs/send/preview">
                {draft.people[0].name} 기준 미리보기
              </Link>
              <a className={`p${ready ? '' : ' off'}`} href="#" onClick={submit}>
                {draft.people.length}명에게 {later ? '예약하기' : '보내기'}
              </a>
            </div>
            <p className="bn">{ready ? (blank ? `월 기본급이 빈 사람 ${blank}명은 미리보기에서 채워 주세요` : ' ') : `${fix?.n}번 칸을 정하면 ${later ? '예약' : '보낼'} 수 있어요`}</p>
          </aside>
        </div>
      </main>
    </div>
  );
}
