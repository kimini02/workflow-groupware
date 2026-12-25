import { Link } from 'react-router-dom';
import Flo from '@/components/assistant/Flo';
import './ToneProjectAIDone.css';

const stop = (e) => e.preventDefault();

export default function ToneProjectAIDonePage() {
  return (
    <div className="pg-ToneProjectAIDone pg-root">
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
          <Link className="on" to="/projects">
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
          <Link className="" to="/projects">
            자료<small>19</small>
          </Link>
        </div>
        <div className="fl">
          <div className="seg">
            <span className="on">전체 업무</span>
            <span>내 업무</span>
          </div>
          <div className="sch">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7"></circle>
              <path d="M20 20l-3.5-3.5"></path>
            </svg>
            업무 이름, 번호로 찾기
          </div>
        </div>
        <div className="kb">
          <section className="col">
            <div className="ch">
              <div>
                할 일<span>8</span>
              </div>
              <a href="#" onClick={stop} aria-label="업무 추가">
                +
              </a>
            </div>
            <div className="cd nw">
              <div className="k">
                WF-20<span className="nwt">새 업무</span>
              </div>
              <h4>실패 횟수 세기와 5회 잠금</h4>
              <div className="ft2">
                <span>12/09 마감</span>
                <div className="ppl">
                  <span className="">정</span>
                </div>
              </div>
            </div>
            <div className="cd nw">
              <div className="k">
                WF-21<span className="nwt">새 업무</span>
              </div>
              <h4>관리자 잠금 풀기 화면</h4>
              <div className="ft2">
                <span>12/11 마감</span>
                <div className="ppl">
                  <span className="">정</span>
                </div>
              </div>
            </div>
            <div className="cd nw">
              <div className="k">
                WF-22<span className="nwt">새 업무</span>
              </div>
              <h4>잠금 안내 문구와 메일</h4>
              <div className="ft2">
                <span>마감 없음</span>
                <div className="ppl">
                  <span className="me">강</span>
                </div>
              </div>
            </div>
            <div className="cd nw">
              <div className="k">
                WF-23<span className="nwt">새 업무</span>
              </div>
              <h4>동시 로그인 실패 테스트</h4>
              <div className="ft2">
                <span>12/14 마감</span>
                <div className="ppl">
                  <span className="">최</span>
                </div>
              </div>
            </div>
            <div className="mr2">4개 더 보기</div>
          </section>
          <section className="col">
            <div className="ch">
              <div>
                진행 중<span>4</span>
              </div>
              <a href="#" onClick={stop} aria-label="업무 추가">
                +
              </a>
            </div>
            <div className="cd ">
              <div className="k">WF-11</div>
              <h4>로그인 5회 실패 시 잠금 정책 적용</h4>
              <div className="ft2">
                <span className="late">12/04 마감 · 3일 지남</span>
                <span className="hi">높음</span>
                <div className="ppl">
                  <span className="">정</span>
                </div>
              </div>
            </div>
            <div className="cd ">
              <div className="k">WF-12</div>
              <h4>결재 알림 메일 문구 정리</h4>
              <div className="ft2">
                <span className="">12/09 마감</span>
                <div className="ppl">
                  <span className="me">강</span>
                </div>
              </div>
            </div>
            <div className="cd ">
              <div className="k">WF-9</div>
              <h4>알림 읽음 처리 개선</h4>
              <div className="ft2">
                <span className="">12/12 마감</span>
                <div className="ppl">
                  <span className="me">강</span>
                  <span className="">최</span>
                </div>
              </div>
            </div>
            <div className="cd ">
              <div className="k">WF-16</div>
              <h4>근태표 엑셀 받기 오류 수정 (병합 셀 깨짐)</h4>
              <div className="ft2">
                <span className="">12/14 마감</span>
                <div className="ppl">
                  <span className="me">강</span>
                </div>
              </div>
            </div>
          </section>
          <section className="col">
            <div className="ch">
              <div>
                완료<span>10</span>
              </div>
            </div>
            <div className="cd done">
              <div className="k">WF-10</div>
              <h4>홈 브리핑 문구 수정</h4>
              <div className="ft2">
                <span className="">12/04 완료</span>
                <div className="ppl">
                  <span className="me">강</span>
                </div>
              </div>
            </div>
            <div className="cd done">
              <div className="k">WF-8</div>
              <h4>결재선 미리보기</h4>
              <div className="ft2">
                <span className="">12/02 완료</span>
                <div className="ppl">
                  <span className="">정</span>
                </div>
              </div>
            </div>
            <div className="cd done">
              <div className="k">WF-7</div>
              <h4>휴가 신청에 반차 선택 추가</h4>
              <div className="ft2">
                <span className="">11/28 완료</span>
                <div className="ppl">
                  <span className="">윤</span>
                  <span className="me">강</span>
                </div>
              </div>
            </div>
            <div className="mr">완료 7개 더 보기</div>
          </section>
        </div>
      </main>
      <div className="dim2"></div>
      <aside className="ap" aria-label="AI 비서 패널">
        <div className="aph">
          <span className="apm">
            <Flo mood="hello" size={40} />
          </span>
          <b>AI 비서</b>
          <Link to="/assistant">크게 보기 ↗</Link>
          <span className="x">✕</span>
        </div>
        <div className="ctx">
          보고 있는 화면 · <b>그룹웨어 고도화 보드</b>
        </div>
        <div className="apb">
          <div className="q2">
            <span>WF-11을 작은 업무로 쪼개 줘</span>
          </div>
          <div className="a2">
            <span className="apm s">
              <Flo mood="calm" size={40} />
            </span>
            <div>
              <p>
                할 일에 업무 <b>4개</b>를 만들었어요.
              </p>
              <div className="made">
                <a href="#" onClick={stop}>
                  <i>WF-20</i>실패 횟수 세기와 5회 잠금
                </a>
                <a href="#" onClick={stop}>
                  <i>WF-21</i>관리자 잠금 풀기 화면
                </a>
                <a href="#" onClick={stop}>
                  <i>WF-22</i>잠금 안내 문구와 메일
                </a>
                <a href="#" onClick={stop}>
                  <i>WF-23</i>동시 로그인 실패 테스트
                </a>
              </div>
              <p className="sm2">WF-11 설명에 이 4개 링크를 남겼어요.</p>
              <div className="undo">
                <a href="#" onClick={stop}>
                  보드에서 보기
                </a>
                <a href="#" onClick={stop}>
                  되돌리기
                </a>
              </div>
            </div>
          </div>
        </div>
        <div className="apin">
          <span>이 프로젝트에 대해 물어보세요</span>
          <i>
            <svg viewBox="0 0 24 24">
              <path d="M12 19V5M6 11l6-6 6 6"></path>
            </svg>
          </i>
        </div>
      </aside>
    </div>
  );
}
