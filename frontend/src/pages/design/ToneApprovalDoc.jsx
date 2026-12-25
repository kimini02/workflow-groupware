import { Link } from 'react-router-dom';
import './ToneApprovalDoc.css';

const stop = (e) => e.preventDefault();

export default function ToneApprovalDocPage() {
  return (
    <div className="pg-ToneApprovalDoc pg-root">
      <main className="main">
        <Link className="bk4" to="/approvals">
          ‹ 결재할 문서
        </Link>
        <div className="hd4">
          <span className="fm4">연차·반차 신청</span>
          <h1>연차 · 12/17–12/18</h1>
          <span className="stt4">내 차례 · 3일째 기다림</span>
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
                8일 <span className="arr4">→</span> 승인하면 <b>6일</b>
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
            <div className="dec4">
              <h3>결재</h3>
              <div className="cm4">
                의견 (선택)
                <br />
                <span>반려할 때는 이유를 적어 주세요</span>
              </div>
              <div className="bt4">
                <a className="rj4" href="#" onClick={stop}>
                  반려
                </a>
                <Link className="ok4" to="/approvals">
                  승인
                </Link>
              </div>
            </div>
            <div className="ln4">
              <h3>결재선</h3>
              <div className="st4 dn">
                <i>✓</i>
                <div>
                  <b>강태오</b> 사원 · 기안<small>12.04 10:12 올림</small>
                </div>
              </div>
              <div className="st4 now">
                <i>2</i>
                <div>
                  <b>박준서</b> 팀장 · 결재 <em>나</em>
                  <small>3일째 기다림</small>
                </div>
              </div>
              <div className="st4">
                <i>3</i>
                <div>
                  <b>김하은</b> 인사팀 · 결재<small>내 다음 차례</small>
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
