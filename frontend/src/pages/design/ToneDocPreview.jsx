import { Link } from 'react-router-dom';
import './ToneDocPreview.css';

const stop = (e) => e.preventDefault();

export default function ToneDocPreviewPage() {
  return (
    <div className="pg-ToneDocPreview pg-root">
      <main className="main">
        <Link className="bk" to="/edocs/send">
          ‹ 문서 보내기
        </Link>
        <div className="hh">
          <h1>미리보기</h1>
          <span>2027년 근로계약서 (계약직) · 받는 사람이 보게 될 모습이에요</span>
        </div>
        <div className="cols">
          <div className="vw">
            <div className="tl">
              <span className="who">
                오지훈<span>플랫폼개발팀</span>
              </span>
              <span>
                ‹ <b>1</b> / 4명 ›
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
                      <mark>오지훈</mark>
                    </td>
                    <th>사원번호</th>
                    <td>
                      <mark>FL-2025-044</mark>
                    </td>
                  </tr>
                  <tr>
                    <th>소&#12288;&#12288;속</th>
                    <td colSpan="3">
                      <mark>플랫폼개발팀</mark>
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
                  <b>4. 임&#12288;&#12288;금</b> : 월 기본급 <mark>2,900,000</mark> 원, 매월 25일 을 명의 계좌로 지급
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
                      성명 : <mark>오지훈</mark> <span className="sp">서명 칸</span>
                    </td>
                  </tr>
                </table>
              </div>
            </div>
            <div className="cap">
              파란 글자가 오지훈에게 채워진 값이에요. 이 미리보기는 받는 사람에게 보내지 않아요.
            </div>
          </div>
          <aside className="sd">
            <h3>받는 사람 4명</h3>
            <p className="sub">한 명씩 눌러서 채워진 값을 확인해요</p>
            <div className="p on">
              <div>
                <b>오지훈</b>
                <small>플랫폼개발팀</small>
              </div>
              <span className="ok">다 채움</span>
            </div>
            <div className="p">
              <div>
                <b>배소율</b>
                <small>디자인팀</small>
              </div>
              <span className="ok">다 채움</span>
            </div>
            <div className="p">
              <div>
                <b>서다인</b>
                <small>경영지원팀</small>
              </div>
              <span className="ok">다 채움</span>
            </div>
            <div className="p">
              <div>
                <b>남궁현</b>
                <small>영업팀</small>
              </div>
              <span className="no">빈 칸 1</span>
            </div>
            <div className="vh">오지훈에게 들어갈 값</div>
            <div className="kv">
              <span className="k">성명</span>
              <span>오지훈</span>
              <span className="k">사원번호</span>
              <span>FL-2025-044</span>
              <span className="k">소속</span>
              <span>플랫폼개발팀</span>
              <span className="k">계약기간</span>
              <span>
                2027.01.01 ~ 06.30<small>모두 같게</small>
              </span>
              <span className="k">월 기본급</span>
              <span>
                2,900,000원<small>인사 정보</small>
              </span>
            </div>
            <div className="fix">
              <b>남궁현의 월 기본급이 비어 있어요</b>
              <p>인사 정보에 월 기본급이 없어요. 채우지 않으면 계약서에 빈칸으로 가요.</p>
              <div className="ln">
                <a href="#" onClick={stop}>
                  인사 정보에 입력
                </a>
                <a href="#" onClick={stop}>
                  이 문서에만 입력
                </a>
              </div>
            </div>
            <div className="bt">
              <Link className="o" to="/edocs/send">
                돌아가기
              </Link>
              <Link className="p2" to="/edocs/send">
                4명에게 예약하기
              </Link>
            </div>
            <p className="bn">빈 칸을 채우면 예약할 수 있어요</p>
          </aside>
        </div>
      </main>
    </div>
  );
}
