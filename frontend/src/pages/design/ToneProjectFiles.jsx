import { Link } from 'react-router-dom';
import './ToneProjectFiles.css';

const stop = (e) => e.preventDefault();

export default function ToneProjectFilesPage() {
  return (
    <div className="pg-ToneProjectFiles pg-root">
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
          <Link className="" to="/projects">
            로드맵
          </Link>
          <Link className="" to="/projects">
            회의록<small>6</small>
          </Link>
          <a className="on" href="#" onClick={stop}>
            자료<small>19</small>
          </a>
        </div>
        <div className="fl8">
          <div className="seg8">
            <span className="on">전체</span>
            <span>보고서 5</span>
            <span>파일 14</span>
          </div>
          <div className="sr8">자료 이름으로 찾기</div>
          <Link className="ai8" to="/projects">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"></path>
            </svg>
            AI로 보고서 만들기
          </Link>
        </div>
        <h3 className="h8">
          보고서 <small>5</small>
        </h3>
        <div className="hd8">
          <span>제목</span>
          <span>상태</span>
          <span>작성</span>
          <span>날짜</span>
        </div>
        <Link className="r8" to="/projects">
          <span className="t8">주간 보고서 · 11/30 – 12/6</span>
          <span className="st8 d">초안</span>
          <span>강태오</span>
          <span>12.07</span>
        </Link>
        <a className="r8" href="#" onClick={stop}>
          <span className="t8">주간 보고서 · 11/23 – 11/29</span>
          <span className="st8">올림</span>
          <span>강태오</span>
          <span>11.30</span>
        </a>
        <a className="r8" href="#" onClick={stop}>
          <span className="t8">주간 보고서 · 11/16 – 11/22</span>
          <span className="st8">올림</span>
          <span>박준서</span>
          <span>11.23</span>
        </a>
        <a className="mr8" href="#" onClick={stop}>
          보고서 2개 더 보기
        </a>
        <h3 className="h8">
          파일 <small>14</small>
          <em>업무와 회의록에 붙인 파일이 여기에 모여요</em>
        </h3>
        <div className="hd9">
          <span>이름</span>
          <span>붙인 곳</span>
          <span>올린 사람</span>
          <span>날짜</span>
          <span className="sz">크기</span>
        </div>
        <div className="r9">
          <span className="t9">
            <i className="x9 pdf">PDF</i>로그인_잠금_정책_초안.pdf
          </span>
          <a className="src9" href="#" onClick={stop}>
            12/1 주간 회의
          </a>
          <span>정민우</span>
          <span>12.01</span>
          <span className="sz">180KB</span>
        </div>
        <div className="r9">
          <span className="t9">
            <i className="x9 doc">DOC</i>결재알림_메일문구_v2.docx
          </span>
          <a className="src9" href="#" onClick={stop}>
            WF-12
          </a>
          <span>강태오</span>
          <span>12.05</span>
          <span className="sz">32KB</span>
        </div>
        <div className="r9">
          <span className="t9">
            <i className="x9 img">IMG</i>휴가캘린더_색상시안.png
          </span>
          <a className="src9" href="#" onClick={stop}>
            WF-14
          </a>
          <span>윤서아</span>
          <span>12.04</span>
          <span className="sz">1.2MB</span>
        </div>
        <div className="r9">
          <span className="t9">
            <i className="x9 xls">XLS</i>근태표_오류_재현.xlsx
          </span>
          <a className="src9" href="#" onClick={stop}>
            WF-16
          </a>
          <span>강태오</span>
          <span>12.03</span>
          <span className="sz">88KB</span>
        </div>
        <div className="r9">
          <span className="t9">
            <i className="x9 aud">M4A</i>디자인리뷰_1207.m4a
          </span>
          <a className="src9" href="#" onClick={stop}>
            12/7 디자인 리뷰
          </a>
          <span>강태오</span>
          <span>12.07</span>
          <span className="sz">48MB</span>
        </div>
        <div className="r9">
          <span className="t9">
            <i className="x9 img">IMG</i>결재선_미리보기_화면.png
          </span>
          <a className="src9" href="#" onClick={stop}>
            WF-8
          </a>
          <span>정민우</span>
          <span>12.02</span>
          <span className="sz">640KB</span>
        </div>
        <a className="mr8" href="#" onClick={stop}>
          파일 8개 더 보기
        </a>
      </main>
    </div>
  );
}
