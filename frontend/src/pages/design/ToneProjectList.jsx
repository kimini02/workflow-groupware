import { Link } from 'react-router-dom';
import './ToneProjectList.css';

const stop = (e) => e.preventDefault();

export default function ToneProjectListPage() {
  return (
    <div className="pg-ToneProjectList pg-root">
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
          <a className="on" href="#" onClick={stop}>
            목록
          </a>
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
          <span className="dd">상태: 전체 ▾</span>
          <span className="dd">담당: 전체 ▾</span>
          <span className="dd">마감 빠른 순 ▾</span>
          <div className="sch">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7"></circle>
              <path d="M20 20l-3.5-3.5"></path>
            </svg>
            업무 이름, 번호로 찾기
          </div>
        </div>
        <div className="tbl">
          <div className="tr th">
            <span>번호</span>
            <span>업무</span>
            <span>상태</span>
            <span>담당</span>
            <span>마감</span>
            <span>중요도</span>
          </div>
          <div className="tr">
            <span className="k">WF-11</span>
            <a className="tt3" href="#" onClick={stop}>
              로그인 5회 실패 시 잠금 정책 적용
            </a>
            <span className="st">
              <i style={{ background: '#2456a0' }}></i>진행 중
            </span>
            <span className="who">
              <span className="ppl">
                <span className="">정</span>
              </span>
              정민우
            </span>
            <span className="late">12/04 · 3일 지남</span>
            <span className="hi">높음</span>
          </div>
          <div className="tr">
            <span className="k">WF-12</span>
            <a className="tt3" href="#" onClick={stop}>
              결재 알림 메일 문구 정리
            </a>
            <span className="st">
              <i style={{ background: '#2456a0' }}></i>진행 중
            </span>
            <span className="who">
              <span className="ppl">
                <span className="me">강</span>
              </span>
              강태오
            </span>
            <span className="d">12/09</span>
            <span className="lo"></span>
          </div>
          <div className="tr">
            <span className="k">WF-14</span>
            <a className="tt3" href="#" onClick={stop}>
              휴가 캘린더 색상 구분
            </a>
            <span className="st">
              <i style={{ background: '#b0b8c1' }}></i>할 일
            </span>
            <span className="who">
              <span className="ppl">
                <span className="me">강</span>
              </span>
              강태오
            </span>
            <span className="d">12/09</span>
            <span className="lo"></span>
          </div>
          <div className="tr">
            <span className="k">WF-9</span>
            <a className="tt3" href="#" onClick={stop}>
              알림 읽음 처리 개선
            </a>
            <span className="st">
              <i style={{ background: '#2456a0' }}></i>진행 중
            </span>
            <span className="who">
              <span className="ppl">
                <span className="me">강</span>
                <span className="">최</span>
              </span>
              강태오 외 1
            </span>
            <span className="d">12/12</span>
            <span className="lo"></span>
          </div>
          <div className="tr">
            <span className="k">WF-16</span>
            <a className="tt3" href="#" onClick={stop}>
              근태표 엑셀 받기 오류 수정 (병합 셀 깨짐)
            </a>
            <span className="st">
              <i style={{ background: '#2456a0' }}></i>진행 중
            </span>
            <span className="who">
              <span className="ppl">
                <span className="me">강</span>
              </span>
              강태오
            </span>
            <span className="d">12/14</span>
            <span className="lo"></span>
          </div>
          <div className="tr">
            <span className="k">WF-17</span>
            <a className="tt3" href="#" onClick={stop}>
              필독 공지 읽음 현황 조회 API 설계
            </a>
            <span className="st">
              <i style={{ background: '#b0b8c1' }}></i>할 일
            </span>
            <span className="who">
              <span className="ppl">
                <span className="">최</span>
                <span className="me">강</span>
              </span>
              최희운 외 1
            </span>
            <span className="d">12/18</span>
            <span className="hi">높음</span>
          </div>
          <div className="tr">
            <span className="k">WF-18</span>
            <a className="tt3" href="#" onClick={stop}>
              모바일 출근 버튼 위치 조정
            </a>
            <span className="st">
              <i style={{ background: '#b0b8c1' }}></i>할 일
            </span>
            <span className="who">
              <span className="ppl">
                <span className="">윤</span>
              </span>
              윤서아
            </span>
            <span className="d">12/21</span>
            <span className="lo"></span>
          </div>
          <div className="tr">
            <span className="k">WF-19</span>
            <a className="tt3" href="#" onClick={stop}>
              근태 마감 전 미처리 정정 알림
            </a>
            <span className="st">
              <i style={{ background: '#b0b8c1' }}></i>할 일
            </span>
            <span className="who">
              <span className="ppl">
                <span className="">한</span>
              </span>
              한도겸
            </span>
            <span className="d">12/23</span>
            <span className="lo"></span>
          </div>
          <div className="more2">완료 10개 보기 ▸</div>
        </div>
      </main>
    </div>
  );
}
