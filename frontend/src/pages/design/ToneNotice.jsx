import { Link } from 'react-router-dom';
import './ToneNotice.css';

const stop = (e) => e.preventDefault();

export default function ToneNoticePage() {
  return (
    <div className="pg-ToneNotice pg-root">
      <main className="main">
        <div className="tt">
          <h1>
            공지사항<span>48건</span>
          </h1>
          <div className="sch">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7"></circle>
              <path d="M20 20l-3.5-3.5"></path>
            </svg>
            제목, 내용, 작성자로 찾기
          </div>
        </div>
        <div className="tabs">
          <span className="on">전체</span>
          <span>인사</span>
          <span>총무</span>
          <span>IT</span>
          <span>일반</span>
        </div>
        <div className="tb">
          <div className="tr th">
            <span>구분</span>
            <span>제목</span>
            <span>작성</span>
            <span>날짜</span>
            <span className="c">조회</span>
          </div>
          <div className="tr pin">
            <span className="k">필독</span>
            <div className="tt2">
              <Link className="un" to="/notices/1">
                2026년 연말정산 서류 제출 안내 (12/18까지)
              </Link>
              <svg viewBox="0 0 24 24" aria-label="첨부">
                <path d="M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.7 17.2a1.7 1.7 0 01-2.4-2.4L15 7"></path>
              </svg>
            </div>
            <span className="w">인사팀 · 김하은</span>
            <span className="d">12.05</span>
            <span className="c">241</span>
          </div>
          <div className="tr pin">
            <span className="k">필독</span>
            <div className="tt2">
              <a className="" href="#" onClick={stop}>
                사내 보안 점검에 따른 PC 보안 업데이트 설치 요청
              </a>
              <svg viewBox="0 0 24 24" aria-label="첨부">
                <path d="M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.7 17.2a1.7 1.7 0 01-2.4-2.4L15 7"></path>
              </svg>
            </div>
            <span className="w">IT지원팀</span>
            <span className="d">12.03</span>
            <span className="c">198</span>
          </div>
          <div className="tr ">
            <span className="k">인사</span>
            <div className="tt2">
              <a className="" href="#" onClick={stop}>
                12월 24일 오후 반일 근무 안내
              </a>
            </div>
            <span className="w">인사팀 · 김하은</span>
            <span className="d">12.01</span>
            <span className="c">312</span>
          </div>
          <div className="tr ">
            <span className="k">총무</span>
            <div className="tt2">
              <a className="un" href="#" onClick={stop}>
                3층 소회의실 프로젝터 교체 공사 (12/9~12/10 이용 불가)
              </a>
              <em>[2]</em>
            </div>
            <span className="w">총무팀 · 이도윤</span>
            <span className="d">11.30</span>
            <span className="c">87</span>
          </div>
          <div className="tr ">
            <span className="k">일반</span>
            <div className="tt2">
              <a className="" href="#" onClick={stop}>
                종무식 일정 및 장소 안내
              </a>
            </div>
            <span className="w">경영지원팀</span>
            <span className="d">11.28</span>
            <span className="c">156</span>
          </div>
          <div className="tr ">
            <span className="k">IT</span>
            <div className="tt2">
              <a className="un" href="#" onClick={stop}>
                그룹웨어 정기 점검으로 12/13(일) 02:00~06:00 접속 불가
              </a>
            </div>
            <span className="w">IT지원팀 · 오세린</span>
            <span className="d">11.27</span>
            <span className="c">133</span>
          </div>
          <div className="tr ">
            <span className="k">인사</span>
            <div className="tt2">
              <a className="" href="#" onClick={stop}>
                2027년 연차 사용 계획 제출 요청
              </a>
              <svg viewBox="0 0 24 24" aria-label="첨부">
                <path d="M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.7 17.2a1.7 1.7 0 01-2.4-2.4L15 7"></path>
              </svg>
              <em>[5]</em>
            </div>
            <span className="w">인사팀 · 김하은</span>
            <span className="d">11.25</span>
            <span className="c">204</span>
          </div>
          <div className="tr ">
            <span className="k">총무</span>
            <div className="tt2">
              <a className="" href="#" onClick={stop}>
                사내 식당 메뉴 개편 안내 및 의견 받습니다
              </a>
              <em>[12]</em>
            </div>
            <span className="w">총무팀 · 이도윤</span>
            <span className="d">11.20</span>
            <span className="c">289</span>
          </div>
          <div className="tr ">
            <span className="k">일반</span>
            <div className="tt2">
              <a className="" href="#" onClick={stop}>
                11월 우수사원 시상 결과
              </a>
              <em>[8]</em>
            </div>
            <span className="w">경영지원팀</span>
            <span className="d">11.18</span>
            <span className="c">175</span>
          </div>
          <div className="tr ">
            <span className="k">인사</span>
            <div className="tt2">
              <a className="" href="#" onClick={stop}>
                건강검진 미수검자 최종 안내 (12/15 마감, 미수검 시 과태료 대상)
              </a>
            </div>
            <span className="w">인사팀 · 김하은</span>
            <span className="d">11.14</span>
            <span className="c">221</span>
          </div>
        </div>
        <div className="pg">
          <span style={{ width: '200px' }}>48건 중 1–10</span>
          <div className="pages">
            <span>‹</span>
            <span className="on">1</span>
            <span>2</span>
            <span>3</span>
            <span>4</span>
            <span>5</span>
            <span>›</span>
          </div>
          <span style={{ width: '200px' }}></span>
        </div>
      </main>
    </div>
  );
}
