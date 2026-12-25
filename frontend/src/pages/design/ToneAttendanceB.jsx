import { Link } from 'react-router-dom';
import './ToneAttendanceB.css';

const stop = (e) => e.preventDefault();

export default function ToneAttendanceBPage() {
  return (
    <div className="pg-ToneAttendanceB pg-root">
      <main className="main">
        <div className="crumb">
          근태·휴가
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M9 6l6 6-6 6"></path>
          </svg>
          <b>내 근태</b>
        </div>
        <div className="tt">
          <h1>내 근태</h1>
          <a className="ex" href="#" onClick={stop}>
            <svg className="i" viewBox="0 0 24 24" style={{ width: '14px', height: '14px' }}>
              <path d="M12 4v11M7 10l5 5 5-5M5 20h14"></path>
            </svg>
            근태 기록 내보내기
          </a>
        </div>
        <div className="sum">
          <span>
            근무 <b>4일</b>
          </span>
          <span>
            근무 시간 <b>23시간 33분</b> <em>12/4 제외</em>
          </span>
          <span>
            지각 <b className="red">1회</b>
          </span>
          <span>
            남은 연차 <b>8일</b>
          </span>
          <Link className="todo" to="/home">
            12/4 퇴근 기록 없음 · 정정 신청 ›
          </Link>
        </div>
        <div className="body">
          <section>
            <div className="ch">
              <h3>2026년 12월</h3>
              <div className="arw">
                <span>
                  <svg className="i" viewBox="0 0 24 24" aria-label="이전 달" style={{ width: '15px', height: '15px' }}>
                    <path d="M15 6l-6 6 6 6"></path>
                  </svg>
                </span>
                <span>
                  <svg className="i" viewBox="0 0 24 24" aria-label="다음 달" style={{ width: '15px', height: '15px' }}>
                    <path d="M9 6l6 6-6 6"></path>
                  </svg>
                </span>
              </div>
              <span className="btn-s">오늘</span>
              <div className="tg">
                <span className="on">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="2"></rect>
                    <path d="M3 10h18M8 3v4M16 3v4"></path>
                  </svg>
                  달력
                </span>
                <span>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"></path>
                  </svg>
                  목록
                </span>
              </div>
            </div>
            <div className="cal">
              <span className="w" style={{ color: '#e03a3e' }}>
                일
              </span>
              <span className="w">월</span>
              <span className="w">화</span>
              <span className="w">수</span>
              <span className="w">목</span>
              <span className="w">금</span>
              <span className="w" style={{ color: '#2f6fd0' }}>
                토
              </span>
              <div className={'cell {{ c.cls }}'}>
                <span className="n"></span>
                <span className="tm"></span>
                <span className="st" style={{ color: '{{ c.sc }}' }}>
                  <i style={{ background: '{{ c.dot }}' }}></i>
                </span>
                <span className={'chip {{ c.cc }}'}></span>
              </div>
            </div>
            <div className="lg">
              <span>
                <i style={{ background: '#e03a3e' }}></i>지각
              </span>
              <span>
                <em style={{ background: '#e6eef9' }}></em>연차
              </span>
              <span>
                <em style={{ background: '#f2f4f6' }}></em>승인 대기
              </span>
            </div>
          </section>
          <div className="vl"></div>
          <aside className="rc">
            <div className="rh">
              <h4>오늘의 근무</h4>
              <span>12월 7일 월요일</span>
            </div>
            <div className="clock">출근 전</div>
            <div className="kv">
              출근 인정 시간<b>10:10까지</b>
            </div>
            <div className="kv">
              12월 근태 마감<b>1월 5일(화) · 29일 남음</b>
            </div>
            <a className="go" href="#" onClick={stop}>
              출근하기
            </a>
            <Link className="lk" to="/home">
              출퇴근 기록 정정 ›
            </Link>
            <div className="hr"></div>
            <div className="rh">
              <h4>내 연차</h4>
              <a href="#" onClick={stop}>
                자세히
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 6l6 6-6 6"></path>
                </svg>
              </a>
            </div>
            <div className="lvn">
              <b>
                8<small>일 남음</small>
              </b>
              <span>총 15일</span>
            </div>
            <div className="bar">
              <i style={{ width: '46.7%', background: '#4f78b8' }}></i>
              <i style={{ width: '13.3%', background: '#a9bfe3' }}></i>
            </div>
            <div className="lv">
              <span>
                <em style={{ background: '#4f78b8' }}></em>사용 완료
              </span>
              <b>7일</b>
            </div>
            <div className="lv">
              <span>
                <em style={{ background: '#a9bfe3' }}></em>신청 중 · 12/17~18
              </span>
              <b>2일</b>
            </div>
            <div className="hr" style={{ margin: '14px 0 14px' }}></div>
            <div className="rh">
              <h4>최근 신청 내역</h4>
              <a href="#" onClick={stop}>
                전체
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 6l6 6-6 6"></path>
                </svg>
              </a>
            </div>
            <div style={{ marginTop: '6px' }}>
              <Link className="rq" to="/approvals?box=mine">
                <div>
                  연차 · 2일<small>12/17 ~ 12/18 · 박준서 팀장 확인 중</small>
                </div>
                <span>
                  <i style={{ background: '#b0b8c1' }}></i>대기
                </span>
              </Link>
              <div className="rq">
                <div>
                  퇴근 기록 정정<small>12/03 · 18:40 퇴근 누락</small>
                </div>
                <span className="plain">승인</span>
              </div>
              <div className="rq">
                <div className="cut">
                  외근 · 판교 고객사 정기 점검 미팅 및 장애 회고<small>12/02</small>
                </div>
                <span className="plain">승인</span>
              </div>
              <div className="rq">
                <div>
                  연장 근무 · 2시간<small>11/27 · 사전 신청 없이 올림</small>
                </div>
                <span style={{ color: '#e03a3e' }}>
                  <i style={{ background: '#e03a3e' }}></i>반려
                </span>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
