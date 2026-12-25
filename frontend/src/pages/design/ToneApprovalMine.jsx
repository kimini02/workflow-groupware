import './ToneApprovalMine.css';

const stop = (e) => e.preventDefault();

export default function ToneApprovalMinePage() {
  return (
    <div className="pg-ToneApprovalMine pg-root">
      <main className="main">
        <a className="bk4" href="#" onClick={stop}>
          ‹ 올린 문서
        </a>
        <div className="hd4">
          <span className="fm4">연차·반차 신청</span>
          <h1>연차 · 12/17–12/18</h1>
          <span className="stt4">진행 중 · 박준서 팀장 확인 중</span>
        </div>
        <div className="mt4">강태오 사원 · 플랫폼개발팀 · 12월 4일(금) 10:12 올림</div>
        <div className="cols4">
          <article className="doc4">
            <dl className="kv6">
              <dt>휴가 종류</dt>
              <dd>연차</dd>
              <dt>기간</dt>
              <dd>
                2026년 12월 17일(목) – 12월 18일(금) · <b>2일</b>
              </dd>
              <dt>사유</dt>
              <dd>개인 사유</dd>
              <dt>업무 인수자</dt>
              <dd>
                최희운 <span className="sub6">WF-17 함께 담당</span>
              </dd>
              <dt>남은 연차</dt>
              <dd>
                8일 <span className="arr4">→</span> 승인되면 <b>6일</b>
              </dd>
            </dl>
            <section className="ctx4">
              <h3>이 기간 우리 팀</h3>
              <div className="wk4">
                <div>
                  <small>12/17 목</small>
                  <b>휴가자 없음</b>
                  <span>팀 회의 없음</span>
                </div>
                <div>
                  <small>12/18 금</small>
                  <b>휴가자 없음</b>
                  <span>WF-17 마감 (최희운·강태오)</span>
                </div>
              </div>
              <p className="nt4">승인된 휴가와 프로젝트 마감에서 가져왔어요.</p>
            </section>
            <section className="his4">
              <h3>기록</h3>
              <div>
                <span>12.04 10:12</span>강태오 올림
              </div>
              <div>
                <span>12.04 10:12</span>결재선 자동 지정 · 연차 규칙(팀장 → 인사팀)
              </div>
            </section>
          </article>
          <aside className="side4">
            <div className="dec4 my4">
              <h3>지금 상태</h3>
              <p className="now4">
                <b>박준서 팀장</b>이 확인하고 있어요.<span>12월 4일에 올렸고 3일째예요.</span>
              </p>
              <a className="wd4" href="#" onClick={stop}>
                회수하기
              </a>
              <p className="wdn">
                아직 아무도 승인하지 않아서 회수할 수 있어요. 회수하면 박준서 팀장에게 알림이 가고, 임시 저장으로
                돌아와요.
              </p>
            </div>
            <div className="ln4">
              <h3>결재선</h3>
              <div className="st4 dn">
                <i>✓</i>
                <div>
                  <b>강태오</b> 사원 · 기안 <em>나</em>
                  <small>12.04 10:12 올림</small>
                </div>
              </div>
              <div className="st4 now">
                <i>2</i>
                <div>
                  <b>박준서</b> 팀장 · 결재<small>확인 중 · 3일째</small>
                </div>
              </div>
              <div className="st4">
                <i>3</i>
                <div>
                  <b>김하은</b> 인사팀 · 결재<small>팀장 승인 뒤</small>
                </div>
              </div>
              <div className="ref4">참조 없음</div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
