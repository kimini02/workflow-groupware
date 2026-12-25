import { Link } from 'react-router-dom';
import './ToneApprovalWrite.css';

const stop = (e) => e.preventDefault();

export default function ToneApprovalWritePage() {
  return (
    <div className="pg-ToneApprovalWrite pg-root">
      <main className="main">
        <div className="hd4" style={{ marginTop: '24px' }}>
          <h1>결재 올리기</h1>
        </div>
        <div className="fp7">
          <a className="on" href="#" onClick={stop}>
            연차·반차 신청
          </a>
          <a href="#" onClick={stop}>
            출퇴근 정정
          </a>
          <a href="#" onClick={stop}>
            연장 근무 신청
          </a>
          <a href="#" onClick={stop}>
            일반 품의
          </a>
          <span className="fpn">근태·휴가에서 신청해도 이 화면이 열려요</span>
        </div>
        <div className="cols4">
          <article className="doc4">
            <div className="f7">
              <label>휴가 종류</label>
              <div className="seg7">
                <span>연차</span>
                <span>오전 반차</span>
                <span className="on">오후 반차</span>
                <span>병가</span>
                <span>경조</span>
              </div>
            </div>
            <div className="f7">
              <label>날짜</label>
              <div className="row7">
                <div className="in7 dt7">
                  2026. 12. 22 (화)
                  <svg viewBox="0 0 24 24">
                    <rect x="4" y="5" width="16" height="15" rx="2"></rect>
                    <path d="M4 10h16M9 3v4M15 3v4"></path>
                  </svg>
                </div>
                <span className="dy7">
                  오후 반차 · <b>0.5일</b>
                </span>
              </div>
            </div>
            <div className="f7">
              <label>사유</label>
              <div className="in7 ta7">병원 진료</div>
            </div>
            <div className="f7">
              <label>
                업무 인수자 <em>선택</em>
              </label>
              <div className="in7 sel7">
                최희운<span>▾</span>
              </div>
            </div>
            <section className="ctx4" style={{ marginTop: '28px' }}>
              <h3>12/22(화) 우리 팀</h3>
              <div className="ln7">
                <span>휴가자</span>
                <b>없음</b>
              </div>
              <div className="ln7">
                <span>내 업무 마감</span>
                <b>없음</b>
              </div>
              <p className="nt7">승인된 휴가와 프로젝트 마감에서 가져왔어요.</p>
            </section>
          </article>
          <aside className="side4">
            <div className="lv7">
              <h3>내 연차</h3>
              <div className="ln7">
                <span>남은 연차</span>
                <b>8일</b>
              </div>
              <div className="ln7">
                <span>
                  승인 기다리는 것 <small>12/17–18</small>
                </span>
                <b>− 2일</b>
              </div>
              <div className="ln7">
                <span>이 신청</span>
                <b>− 0.5일</b>
              </div>
              <div className="ln7 tot">
                <span>모두 승인되면</span>
                <b>5.5일</b>
              </div>
            </div>
            <h3 className="lh7">결재선</h3>
            <div className="st4 dn">
              <i>1</i>
              <div>
                <b>강태오</b> 사원 · 기안 <em>나</em>
              </div>
            </div>
            <div className="st4">
              <i>2</i>
              <div>
                <b>박준서</b> 팀장 · 결재
              </div>
            </div>
            <div className="st4">
              <i>3</i>
              <div>
                <b>김하은</b> 인사팀 · 결재
              </div>
            </div>
            <div className="ref4">연차 규칙(팀장 → 인사팀)으로 자동 지정 · 참조 없음</div>
            <div className="bt7">
              <a href="#" onClick={stop}>
                임시 저장
              </a>
              <Link className="pr" to="/approvals?box=mine">
                결재 올리기
              </Link>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
