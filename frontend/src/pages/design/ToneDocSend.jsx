import { Link } from 'react-router-dom';
import './ToneDocSend.css';

const stop = (e) => e.preventDefault();

export default function ToneDocSendPage() {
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
                <em>HWP</em>2027_근로계약서_계약직.hwp
              </span>
              <span>
                ‹ <b>1</b> / 1 ›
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
                    <td colSpan="3">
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
                  <span className="fd ask">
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
                <b>2027_근로계약서_계약직.hwp</b>
                <small>1쪽 · 48KB</small>
              </div>
              <label className="cb">
                <span className="bx">✓</span>문서 양식에 저장해서 다음에도 쓰기
              </label>
            </section>
            <section>
              <div className="sh">
                <span className="st">2</span>
                <h3>채울 칸</h3>
                <span>6곳</span>
              </div>
              <p className="ai">
                AI가 원본에서 <b>6곳</b>을 찾았어요. 맞는지 확인해 주세요.
              </p>
              <div className="fr">
                <span className="nm">1</span>
                <span className="k">성명</span>
                <span className="sel">
                  이름 <small>인사 정보</small>
                </span>
              </div>
              <div className="fr">
                <span className="nm">2</span>
                <span className="k">사원번호</span>
                <span className="sel">
                  사원번호 <small>인사 정보</small>
                </span>
              </div>
              <div className="fr">
                <span className="nm">3</span>
                <span className="k">소속</span>
                <span className="sel">
                  부서 <small>인사 정보</small>
                </span>
              </div>
              <div className="fr">
                <span className="nm">4</span>
                <span className="k">계약기간</span>
                <span className="sel">
                  2027.01.01 ~ 2027.06.30 <small>모두 같게</small>
                </span>
              </div>
              <div className="fr">
                <span className="nm g">5</span>
                <span className="k">월 기본급</span>
                <span className="sel ask">
                  고르세요 <small>인사 정보 · 엑셀 · 모두 같게</small>
                </span>
                <span className="qn">"금액" 옆 빈칸이에요. 어디서 가져올지 정해 주세요.</span>
              </div>
              <div className="fr">
                <span className="nm">6</span>
                <span className="k">서명 칸</span>
                <span className="sel">
                  을 서명란 <small>받는 사람</small>
                </span>
              </div>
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
                <span>4명</span>
                <a href="#" onClick={stop}>
                  직접 고르기
                </a>
              </div>
              <div className="fi">
                <span className="chip">고용 형태 · 계약직</span>
              </div>
              <div className="ppl">
                <span>
                  오지훈<small>플랫폼개발팀</small>
                </span>
                <span>
                  배소율<small>디자인팀</small>
                </span>
                <span>
                  서다인<small>경영지원팀</small>
                </span>
                <span>
                  남궁현<small>영업팀</small>
                </span>
              </div>
            </section>
            <section>
              <div className="sh">
                <span className="st">4</span>
                <h3>보낼 때</h3>
              </div>
              <div className="sg2">
                <span>지금 보내기</span>
                <span className="on">예약하기</span>
              </div>
              <div className="kv">
                <span className="k">보내는 때</span>
                <span className="sel">12월 15일(화) 09:00</span>
                <span className="k">서명 마감</span>
                <span className="sel">12월 22일(화)</span>
              </div>
              <p className="nt">마감 하루 전에 서명 안 한 사람에게 한 번 더 알려요.</p>
            </section>
            <div className="bt">
              <Link className="o" to="/edocs/send/preview">
                오지훈 기준 미리보기
              </Link>
              <Link className="p off" to="/edocs">
                4명에게 예약하기
              </Link>
            </div>
            <p className="bn">5번 칸을 정하면 예약할 수 있어요</p>
          </aside>
        </div>
      </main>
    </div>
  );
}
