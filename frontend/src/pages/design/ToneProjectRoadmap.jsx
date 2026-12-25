import { Link } from 'react-router-dom';
import './ToneProjectRoadmap.css';

export default function ToneProjectRoadmapPage() {
  return (
    <div className="pg-ToneProjectRoadmap pg-root">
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
          <Link className="" to="/projects">
            보드
          </Link>
          <Link className="" to="/projects">
            목록
          </Link>
          <Link className="on" to="/projects">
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
        <div className="rm" style={{ height: '518px' }}>
          <div className="lc">
            <div className="ln g" style={{ top: '40px' }}>
              <span className="car">▸</span>
              <div>근태 표 개선</div>
            </div>
            <div className="ln g" style={{ top: '92px' }}>
              <span className="car">▸</span>
              <div>결재 알림</div>
            </div>
            <div className="ln g" style={{ top: '144px' }}>
              <span className="car">▾</span>
              <div>휴가·캘린더</div>
            </div>
            <div className="ln t" style={{ top: '196px' }}>
              반차 선택 추가<small>WF-7</small>
            </div>
            <div className="ln t" style={{ top: '248px' }}>
              캘린더 색상 구분<small>WF-14</small>
            </div>
            <div className="ln g" style={{ top: '300px' }}>
              <span className="car">▸</span>
              <div>로그인 보안</div>
            </div>
            <div className="ln g" style={{ top: '352px' }}>
              <span className="car">▸</span>
              <div>필독 공지</div>
            </div>
            <div className="ln g" style={{ top: '404px' }}>
              <span className="car">▸</span>
              <div>모바일 출근</div>
            </div>
            <div className="ln g" style={{ top: '456px' }}>
              <span className="car">▸</span>
              <div>
                근태 마감 알림<small>결재 알림 다음</small>
              </div>
            </div>
          </div>
          <div className="tl" style={{ width: '926px' }}>
            <div className="mb" style={{ left: '0.0px', width: '211.9px', background: '#f8f9fb' }}>
              <span>10월</span>
            </div>
            <div className="mb" style={{ left: '211.9px', width: '235.4px', background: '#fff' }}>
              <span>11월</span>
            </div>
            <div className="mb" style={{ left: '447.3px', width: '243.3px', background: '#f8f9fb' }}>
              <span>12월</span>
            </div>
            <div className="mb" style={{ left: '690.6px', width: '235.39999999999998px', background: '#fff' }}>
              <span>2027년 1월</span>
            </div>
            <div className="td" style={{ left: '493.4px', height: '494px' }}></div>
            <div className="tdl" style={{ left: '494.4px' }}>
              오늘 12.7
            </div>
            <div
              className="br"
              style={{
                left: '0.0px',
                top: '50px',
                width: '306.1px',
                height: '32px',
                background: '#f0f2f4',
                borderLeftColor: '#8b95a1',
              }}
            >
              <em style={{ color: '#333d4b' }}>7/7 완료</em>
              <div className="av">
                <span className="me">강</span>
                <span className="">정</span>
              </div>
            </div>
            <div
              className="br"
              style={{
                left: '219.7px',
                top: '102px',
                width: '306.1px',
                height: '32px',
                background: '#e6eef9',
                borderLeftColor: '#2456a0',
              }}
            >
              <em style={{ color: '#333d4b' }}>2/5 · 12/11 마감</em>
              <div className="av">
                <span className="me">강</span>
                <span className="">최</span>
              </div>
            </div>
            <div
              className="br"
              style={{
                left: '329.6px',
                top: '154px',
                width: '251.1px',
                height: '32px',
                background: '#e1f2ef',
                borderLeftColor: '#14907e',
              }}
            >
              <em style={{ color: '#333d4b' }}>1/2 · 12/18 마감</em>
              <div className="av">
                <span className="me">강</span>
                <span className="">윤</span>
              </div>
            </div>
            <div
              className="br"
              style={{
                left: '329.6px',
                top: '209px',
                width: '94.2px',
                height: '26px',
                background: '#e1f2ef',
                borderLeftColor: '#14907e',
              }}
            >
              <div className="av">
                <span className="">윤</span>
                <span className="me">강</span>
              </div>
            </div>
            <div className="out" style={{ left: '431.8px', top: '209px', height: '26px' }}>
              <em style={{ color: '#333d4b' }}>완료</em>
            </div>
            <div
              className="br"
              style={{
                left: '447.3px',
                top: '261px',
                width: '62.8px',
                height: '26px',
                background: '#e1f2ef',
                borderLeftColor: '#14907e',
              }}
            >
              <div className="av">
                <span className="me">강</span>
              </div>
            </div>
            <div className="out" style={{ left: '518.1px', top: '261px', height: '26px' }}>
              <em style={{ color: '#333d4b' }}>12/9 마감</em>
            </div>
            <div
              className="br"
              style={{
                left: '384.5px',
                top: '310px',
                width: '86.3px',
                height: '32px',
                background: '#fdeeee',
                borderLeftColor: '#e03a3e',
              }}
            >
              <div className="av">
                <span className="">정</span>
              </div>
            </div>
            <div className="out" style={{ left: '478.8px', top: '310px', height: '32px' }}>
              <em style={{ color: '#e03a3e' }}>3일 지남</em>
            </div>
            <div
              className="br"
              style={{
                left: '549.3px',
                top: '362px',
                width: '251.1px',
                height: '32px',
                background: '#e6f4e9',
                borderLeftColor: '#2f9a50',
              }}
            >
              <em style={{ color: '#333d4b' }}>0/1 · 1/15 마감</em>
              <div className="av">
                <span className="">최</span>
                <span className="me">강</span>
              </div>
            </div>
            <div
              className="br"
              style={{
                left: '549.3px',
                top: '414px',
                width: '196.2px',
                height: '32px',
                background: '#e2f1fa',
                borderLeftColor: '#1c86bd',
              }}
            >
              <em style={{ color: '#333d4b' }}>0/1 · 1/8 마감</em>
              <div className="av">
                <span className="">윤</span>
              </div>
            </div>
            <div
              className="br"
              style={{
                left: '714.1px',
                top: '466px',
                width: '196.2px',
                height: '32px',
                background: '#e8ecf5',
                borderLeftColor: '#33508f',
              }}
            >
              <em style={{ color: '#333d4b' }}>0/1 · 1/29 마감</em>
              <div className="av">
                <span className="">한</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
