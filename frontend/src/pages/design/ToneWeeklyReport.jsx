import { Link } from 'react-router-dom';
import './ToneWeeklyReport.css';

const stop = (e) => e.preventDefault();

export default function ToneWeeklyReportPage() {
  return (
    <div className="pg-ToneWeeklyReport pg-root">
      <main className="main">
        <div className="crumb">프로젝트 › 내가 속한 프로젝트</div>
        <div className="tt">
          <h1>그룹웨어 고도화</h1>
          <span className="key">WF</span>
          <span className="stt">
            <i></i>진행 중
          </span>
        </div>
        <div className="info">
          <span>
            기간<b>2026.10.05 – 2027.01.29</b>
          </span>
          <span>
            리더<b>박준서</b>
          </span>
          <span className="pr">
            진행<b style={{ marginRight: '4px' }}>10 / 22</b>
            <span className="bar">
              <i></i>
            </span>
          </span>
          <span>
            기한 지남<b style={{ color: '#e03a3e' }}>1</b>
          </span>
          <span style={{ marginLeft: 'auto' }} className="ppl">
            <span>박</span>
            <span className="me">강</span>
            <span>최</span>
            <span>정</span>
            <span>윤</span>
            <span>한</span>
          </span>
        </div>
        <div className="ptab">
          <Link className="" to="/projects">
            보드
          </Link>
          <Link className="" to="/projects">
            목록
          </Link>
          <Link className="" to="/projects">
            로드맵
          </Link>
          <Link className="" to="/projects">
            회의록<small>6</small>
          </Link>
          <Link className="on" to="/projects">
            자료<small>19</small>
          </Link>
        </div>
        <div className="rh">
          <div>
            <Link className="bk7" to="/projects">
              ‹ 자료
            </Link>
            <h1>
              주간 보고서 <span className="dr7">AI 초안 · 올리기 전</span>
            </h1>
            <div className="rm">지난주 11월 30일(월) – 12월 6일(일) · 업무 기록과 회의록에서 만들었어요</div>
          </div>
          <div className="acts7">
            <a className="cn7" href="#" onClick={stop}>
              초안 버리기
            </a>
            <Link className="go7" to="/projects">
              보고서 올리기
            </Link>
          </div>
        </div>
        <div className="rb">
          <article className="doc">
            <div className="sum7">
              <div>
                <small>지난주 완료</small>
                <b>2</b>
              </div>
              <div>
                <small>진행 중</small>
                <b>4</b>
              </div>
              <div>
                <small>기한 지남</small>
                <b className="r">1</b>
              </div>
              <div>
                <small>전체 진행</small>
                <b>10 / 22</b>
              </div>
            </div>
            <section>
              <h3>한 줄 요약</h3>
              <div className="ta">
                결재선 미리보기와 홈 브리핑 문구를 끝냈어요. 로그인 잠금(WF-11)은 3일 늦어져 4개로 나눠 진행해요.
              </div>
            </section>
            <section>
              <h3>지난주 한 일</h3>
              <ul className="ls7">
                <li className="">
                  <span>결재선 미리보기 완료</span>
                  <a className="tk7" href="#" onClick={stop}>
                    WF-8
                  </a>
                </li>
                <li className="">
                  <span>홈 브리핑 문구 수정 완료</span>
                  <a className="tk7" href="#" onClick={stop}>
                    WF-10
                  </a>
                </li>
                <li className="">
                  <span>12/1 주간 회의 — 로그인 잠금 5회 기준, 필독 읽음 현황은 1월로</span>
                  <a className="tk7" href="#" onClick={stop}>
                    회의록
                  </a>
                </li>
              </ul>
            </section>
            <section className="edit7">
              <h3>늦어지는 일</h3>
              <ul className="ls7">
                <li className="on">
                  <span>
                    로그인 잠금 정책 적용 — 12/04 마감, 관리자 해제 범위 논의로 늦어짐. 작은 업무 4개로 나눔
                    <i className="cur7"></i>
                  </span>
                  <a className="tk7" href="#" onClick={stop}>
                    WF-11
                  </a>
                </li>
              </ul>
            </section>
            <section>
              <h3>이번 주 할 일</h3>
              <ul className="ls7">
                <li className="">
                  <span>결재 알림 메일 문구 정리 · 강태오 · 12/09</span>
                  <a className="tk7" href="#" onClick={stop}>
                    WF-12
                  </a>
                </li>
                <li className="">
                  <span>휴가 캘린더 색상 구분 · 강태오 · 12/09</span>
                  <a className="tk7" href="#" onClick={stop}>
                    WF-14
                  </a>
                </li>
                <li className="">
                  <span>실패 횟수 세기와 5회 잠금 · 정민우 · 12/09</span>
                  <a className="tk7" href="#" onClick={stop}>
                    WF-20
                  </a>
                </li>
                <li className="">
                  <span>알림 읽음 처리 개선 · 강태오 외 1 · 12/12</span>
                  <a className="tk7" href="#" onClick={stop}>
                    WF-9
                  </a>
                </li>
              </ul>
            </section>
            <section>
              <h3>도움이 필요한 것</h3>
              <div className="ta ph7">AI가 찾지 못했어요. 필요하면 직접 적어 주세요.</div>
            </section>
          </article>
          <aside className="opt7">
            <h3>올리기 설정</h3>
            <dl>
              <dt>공개</dt>
              <dd>
                <span className="sel7">프로젝트 멤버 ▾</span>
              </dd>
              <dt>알림</dt>
              <dd>
                <span className="sel7">박준서 팀장 ▾</span>
              </dd>
              <dt>기간</dt>
              <dd>
                <span className="sel7">지난주 ▾</span>
              </dd>
            </dl>
            <div className="re7">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"></path>
              </svg>
              <a href="#" onClick={stop}>
                AI로 다시 만들기
              </a>
            </div>
            <p className="nt7">숫자와 업무는 WorkFlow 기록 그대로예요. 문장은 고칠 수 있어요.</p>
          </aside>
        </div>
      </main>
    </div>
  );
}
