import './ToneDocSign.css';

const stop = (e) => e.preventDefault();

export default function ToneDocSignPage() {
  return (
    <div className="pg-ToneDocSign pg-root">
      <main className="main">
        <a className="bk9" href="#" onClick={stop}>
          ‹ 서명할 문서
        </a>
        <div className="hd9">
          <h1>2027년 연봉계약서</h1>
          <span className="st9">서명 전 · 마감 12/11(금) · 4일 남음</span>
        </div>
        <div className="mt9">인사팀 김하은 · 12월 1일(화) 보냄</div>
        <div className="cols9">
          <div className="vw9">
            <div className="tl9">
              <span className="fn9">
                <em>HWP</em>2027_연봉계약서_플로우랩.hwp
              </span>
              <span className="pz9">
                ‹ <b>1</b> / 2 ›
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
                    <th rowSpan="2">갑</th>
                    <th>회 사 명</th>
                    <td>주식회사 플로우랩</td>
                    <th>대 표 자</th>
                    <td>한 지 원</td>
                  </tr>
                  <tr>
                    <th>소 재 지</th>
                    <td colSpan="3">서울특별시 성동구 성수이로 00, 5층</td>
                  </tr>
                  <tr>
                    <th rowSpan="2">을</th>
                    <th>성&#12288;&#12288;명</th>
                    <td>
                      <mark>강태오</mark>
                    </td>
                    <th>사원번호</th>
                    <td>
                      <mark>FL-2024-031</mark>
                    </td>
                  </tr>
                  <tr>
                    <th>소&#12288;&#12288;속</th>
                    <td>
                      <mark>플랫폼개발팀</mark>
                    </td>
                    <th>직&#12288;&#12288;급</th>
                    <td>
                      <mark>사원</mark>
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
                      <mark>38,400,000원</mark>
                    </td>
                    <td>월 3,200,000원</td>
                  </tr>
                  <tr>
                    <td>고정 연장근로수당</td>
                    <td className="r">
                      <mark>3,600,000원</mark>
                    </td>
                    <td>월 10시간분</td>
                  </tr>
                  <tr>
                    <th>합&#12288;계</th>
                    <th className="r">
                      <mark>42,000,000원</mark>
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
                      성명 : <mark>강태오</mark> <span className="sp9">서명 칸</span>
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
                <small>2쪽 모두 열어 봄 · 12/05</small>
              </div>
            </div>
            <h3>서명</h3>
            <div className="tb9">
              <span className="on">직접 그리기</span>
              <span>저장한 서명</span>
            </div>
            <div className="pad9">
              <svg viewBox="0 0 300 110">
                <path
                  d="M38 72c14-30 24-44 30-40s-10 40-4 44 18-26 26-28-2 22 6 24 16-22 24-22 0 18 8 18 20-14 30-16 6 10 14 10 22-8 40-12"
                  fill="none"
                  stroke="#191f28"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <a href="#" onClick={stop}>
                지우기
              </a>
            </div>
            <label className="cb9">
              <span className="box9">✓</span>계약 내용을 확인했고 이 서명을 쓰는 데 동의해요
            </label>
            <a className="sb9" href="#" onClick={stop}>
              서명하고 보내기
            </a>
            <p className="nt9">보내면 인사팀에 알림이 가요. 서명한 문서는 받은 문서 전체에 PDF로 보관돼요.</p>
            <div className="qa9">
              <span>내용이 다른가요?</span>
              <a href="#" onClick={stop}>
                인사팀에 묻기
              </a>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
