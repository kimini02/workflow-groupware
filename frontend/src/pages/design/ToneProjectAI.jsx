import { Link } from 'react-router-dom';
import Flo from '@/components/assistant/Flo';
import './ToneProjectAI.css';

const stop = (e) => e.preventDefault();

export default function ToneProjectAIPage() {
  return (
    <div className="pg-ToneProjectAI pg-root">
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
            진행<b style={{ marginRight: '4px' }}>10 / 18</b>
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
                할 일<span>4</span>
              </div>
              <a href="#" onClick={stop} aria-label="업무 추가">
                +
              </a>
            </div>
            <div className="cd ">
              <div className="k">WF-14</div>
              <h4>휴가 캘린더 색상 구분</h4>
              <div className="ft2">
                <span className="">12/09 마감</span>
                <div className="ppl">
                  <span className="me">강</span>
                </div>
              </div>
            </div>
            <div className="cd ">
              <div className="k">WF-17</div>
              <h4>필독 공지 읽음 현황 조회 API 설계</h4>
              <div className="ft2">
                <span className="">12/18 마감</span>
                <span className="hi">높음</span>
                <div className="ppl">
                  <span className="">최</span>
                  <span className="me">강</span>
                </div>
              </div>
            </div>
            <div className="cd ">
              <div className="k">WF-18</div>
              <h4>모바일 출근 버튼 위치 조정</h4>
              <div className="ft2">
                <span className="">12/21 마감</span>
                <div className="ppl">
                  <span className="">윤</span>
                </div>
              </div>
            </div>
            <div className="cd ">
              <div className="k">WF-19</div>
              <h4>근태 마감 전 미처리 정정 알림</h4>
              <div className="ft2">
                <span className="">12/23 마감</span>
                <div className="ppl">
                  <span className="">한</span>
                </div>
              </div>
            </div>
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
          <div className="sg">
            <Link to="/projects">지난주 보고서 써 줘</Link>
            <a href="#" onClick={stop}>
              기한 지난 업무 알려 줘
            </a>
            <Link to="/projects">WF-11을 작은 업무로 쪼개 줘</Link>
          </div>
          <div className="q2">
            <span>이번 주에 챙겨야 할 업무 뭐야?</span>
          </div>
          <div className="a2">
            <span className="apm s">
              <Flo mood="calm" size={40} />
            </span>
            <div>
              <p>
                기한 지난 업무 <b className="r">1개</b>, 이번 주(12/13까지) 마감 <b>3개</b>예요.
              </p>
              <div className="tl">
                <a href="#" onClick={stop}>
                  <i className="k2">WF-11</i>
                  <span>로그인 5회 실패 시 잠금 정책 적용</span>
                  <em className="late2">3일 지남</em>
                  <small>정민우</small>
                </a>
                <a href="#" onClick={stop}>
                  <i className="k2">WF-12</i>
                  <span>결재 알림 메일 문구 정리</span>
                  <em>12/09</em>
                  <small>강태오</small>
                </a>
                <a href="#" onClick={stop}>
                  <i className="k2">WF-14</i>
                  <span>휴가 캘린더 색상 구분</span>
                  <em>12/09</em>
                  <small>강태오</small>
                </a>
                <a href="#" onClick={stop}>
                  <i className="k2">WF-9</i>
                  <span>알림 읽음 처리 개선</span>
                  <em>12/12</em>
                  <small>강태오 외 1</small>
                </a>
              </div>
              <p className="sm2">강태오 님 업무가 3개예요. WF-12와 WF-14가 같은 날 마감이에요.</p>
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
