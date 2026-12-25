import './ToneCalendar.css';

export default function ToneCalendarPage() {
  return (
    <div className="pg-ToneCalendar pg-root">
      <main className="main">
        <div className="tt">
          <h1>2026년 12월</h1>
          <div className="arw">
            <span>
              <svg className="i" viewBox="0 0 24 24" aria-label="이전 달" style={{ width: '16px', height: '16px' }}>
                <path d="M15 6l-6 6 6 6"></path>
              </svg>
            </span>
            <span>
              <svg className="i" viewBox="0 0 24 24" aria-label="다음 달" style={{ width: '16px', height: '16px' }}>
                <path d="M9 6l6 6-6 6"></path>
              </svg>
            </span>
          </div>
          <span className="btn-s">오늘</span>
          <div className="tg">
            <span className="on">월</span>
            <span>주</span>
            <span>목록</span>
          </div>
        </div>
        <div className="body">
          <section>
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
                <span className={'ev {{ e.k }}'}>
                  <small></small>
                </span>
                <span className="more"></span>
              </div>
            </div>
          </section>
          <div className="vl"></div>
          <aside className="rc">
            <h4>
              이번 주<span>12.7 – 12.13</span>
            </h4>
            <div style={{ marginTop: '6px' }}>
              <div className="day now">
                <div className="d">
                  월<b>7</b>
                </div>
                <div className="none">오늘 일정 없음</div>
              </div>
              <div className="day">
                <div className="d">
                  화<b>8</b>
                </div>
                <div>
                  <div className="it">
                    10:00 플랫폼개발팀 주간 회의<small>3층 소회의실 · 매주 화요일</small>
                  </div>
                </div>
              </div>
              <div className="day">
                <div className="d">
                  수<b>9</b>
                </div>
                <div>
                  <div className="it">최희운 오전 반차</div>
                </div>
              </div>
              <div className="day">
                <div className="d">
                  목<b>10</b>
                </div>
                <div>
                  <div className="it">
                    내 연차 · 10일~11일<small>승인 · 박준서</small>
                  </div>
                </div>
              </div>
            </div>
            <div className="hr"></div>
            <h4>회사 일정</h4>
            <div style={{ marginTop: '6px' }}>
              <div className="co">
                오후 반일 근무<span>12.24 (목)</span>
              </div>
              <div className="co">
                성탄절<span>12.25 (금)</span>
              </div>
              <div className="co">
                종무식 16:00 · 대강당<span>12.30 (수)</span>
              </div>
              <div className="co">
                12월 근태 마감<span>1.5 (화)</span>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
