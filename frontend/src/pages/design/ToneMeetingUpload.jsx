import { Link } from 'react-router-dom';
import './ToneMeetingUpload.css';

const stop = (e) => e.preventDefault();

export default function ToneMeetingUploadPage() {
  return (
    <div className="pg-ToneMeetingUpload pg-root">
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
          <a className="on" href="#" onClick={stop}>
            회의록<small>6</small>
          </a>
          <Link className="" to="/projects">
            자료<small>19</small>
          </Link>
        </div>
        <div className="fl">
          <div className="sch" style={{ marginLeft: '0', width: '300px' }}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7"></circle>
              <path d="M20 20l-3.5-3.5"></path>
            </svg>
            회의 제목, 내용으로 찾기
          </div>
          <a className="rec" href="#" onClick={stop}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"></path>
            </svg>
            AI 정리
          </a>
          <a className="wr2" style={{ marginLeft: '0' }} href="#" onClick={stop}>
            직접 쓰기
          </a>
        </div>
        <div className="mm">
          <nav className="ml">
            <div className="mi pend">
              <span className="dt">
                12.07<small>월</small>
              </span>
              <span className="mt">
                디자인 리뷰<small>AI가 정리 중이에요 · 녹음 52분</small>
              </span>
            </div>
            <a className="mi on" href="#" onClick={stop}>
              <span className="dt">
                12.01<small>화</small>
              </span>
              <span className="mt">
                주간 회의
                <small>
                  <i className="m">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="9" y="3" width="6" height="11" rx="3"></rect>
                      <path d="M5 11a7 7 0 0014 0M12 18v3"></path>
                    </svg>
                  </i>
                  6명 · 할 일 4
                </small>
              </span>
            </a>
            <a className="mi " href="#" onClick={stop}>
              <span className="dt">
                11.27<small>금</small>
              </span>
              <span className="mt">
                알림 기능 범위 정하기<small>4명 · 할 일 3</small>
              </span>
            </a>
            <a className="mi " href="#" onClick={stop}>
              <span className="dt">
                11.24<small>화</small>
              </span>
              <span className="mt">
                주간 회의<small>6명 · 할 일 2</small>
              </span>
            </a>
            <a className="mi " href="#" onClick={stop}>
              <span className="dt">
                11.19<small>목</small>
              </span>
              <span className="mt">
                로그인 보안 점검
                <small>
                  <i className="m">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <rect x="9" y="3" width="6" height="11" rx="3"></rect>
                      <path d="M5 11a7 7 0 0014 0M12 18v3"></path>
                    </svg>
                  </i>
                  3명 · 할 일 2
                </small>
              </span>
            </a>
            <a className="mi " href="#" onClick={stop}>
              <span className="dt">
                11.17<small>화</small>
              </span>
              <span className="mt">
                주간 회의<small>5명 · 할 일 3</small>
              </span>
            </a>
            <a className="mi " href="#" onClick={stop}>
              <span className="dt">
                11.10<small>화</small>
              </span>
              <span className="mt">
                휴가 캘린더 기획<small>4명 · 할 일 5</small>
              </span>
            </a>
          </nav>
          <article className="md">
            <div className="mh">
              <h2>주간 회의</h2>
              <span className="ed">수정</span>
            </div>
            <div className="ai">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"></path>
              </svg>
              <span>AI가 녹음 40분을 정리했고, 강태오가 확인했어요</span>
              <a href="#" onClick={stop}>
                녹음 듣기
              </a>
              <a href="#" onClick={stop}>
                받아쓴 글
              </a>
            </div>
            <dl className="kv4">
              <dt>일시</dt>
              <dd>2026년 12월 1일(화) 10:00 – 10:40</dd>
              <dt>장소</dt>
              <dd>3층 소회의실</dd>
              <dt>참석</dt>
              <dd>
                박준서 · 강태오 · 최희운 · 정민우 · 윤서아 <s>한도겸</s>
              </dd>
              <dt>정한 것</dt>
              <dd>
                <ol className="dc">
                  <li>로그인 잠금은 5회 실패 기준, 잠금 풀기는 관리자만</li>
                  <li>결재 알림 메일 문구는 이번 주 안에 확정</li>
                  <li>필독 공지 읽음 현황은 1월로 미룸</li>
                </ol>
              </dd>
              <dt>할 일</dt>
              <dd>
                <div className="tr4 th4">
                  <span>내용</span>
                  <span>담당</span>
                  <span>마감</span>
                  <span></span>
                </div>
                <div className="tr4">
                  <span>로그인 잠금 정책 적용</span>
                  <span className="w4">정민우</span>
                  <span className="w4">12/04</span>
                  <Link className="lk3" to="/projects">
                    WF-11
                  </Link>
                </div>
                <div className="tr4">
                  <span>결재 알림 메일 문구 초안</span>
                  <span className="w4">강태오</span>
                  <span className="w4">12/09</span>
                  <Link className="lk3" to="/projects">
                    WF-12
                  </Link>
                </div>
                <div className="tr4">
                  <span>필독 공지 읽음 현황 API 설계</span>
                  <span className="w4">최희운</span>
                  <span className="w4">12/18</span>
                  <Link className="lk3" to="/projects">
                    WF-17
                  </Link>
                </div>
                <div className="tr4">
                  <span>모바일 출근 버튼 위치 의견 모으기</span>
                  <span className="w4">윤서아</span>
                  <span className="w4">—</span>
                  <a className="mk" href="#" onClick={stop}>
                    업무로 만들기
                  </a>
                </div>
              </dd>
              <dt>첨부</dt>
              <dd>
                <div className="fz">
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.7 17.2a1.7 1.7 0 01-2.4-2.4L15 7"></path>
                  </svg>
                  로그인_잠금_정책_초안.pdf<span>180KB</span>
                </div>
              </dd>
            </dl>
          </article>
        </div>
      </main>
      <div className="dim"></div>
      <div className="modal" role="dialog" aria-label="AI로 회의록 정리">
        <div className="mhd">
          <h2>AI로 회의록 정리</h2>
          <span className="x" aria-label="닫기">
            ✕
          </span>
        </div>
        <div className="mtab">
          <span className="on">파일 올리기</span>
          <span className="off">
            줌 녹화 가져오기<small>관리자 연결 필요</small>
          </span>
        </div>
        <div className="file">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="9" y="3" width="6" height="11" rx="3"></rect>
            <path d="M5 11a7 7 0 0014 0M12 18v3"></path>
          </svg>
          <div>
            <b>디자인리뷰_1207.m4a</b>
            <small>52분 · 48MB · 올리기 끝</small>
          </div>
          <a href="#" onClick={stop}>
            바꾸기
          </a>
        </div>
        <div className="fbar">
          <i></i>
        </div>
        <div className="fm">
          <label>회의 이름</label>
          <div className="in">디자인 리뷰</div>
        </div>
        <div className="fm two">
          <div>
            <label>날짜</label>
            <div className="in">2026.12.07 (월)</div>
          </div>
          <div>
            <label>시작 시각</label>
            <div className="in">14:00</div>
          </div>
        </div>
        <div className="fm">
          <label>참석자</label>
          <div className="in chips">
            <span>강태오</span>
            <span>최희운</span>
            <span>윤서아</span>
            <em>+ 추가</em>
          </div>
        </div>
        <label className="cons">
          <span className="cb">
            <svg viewBox="0 0 24 24">
              <path d="M5 12l5 5 9-10"></path>
            </svg>
          </span>
          참석자에게 녹음한다고 알렸어요
        </label>
        <div className="mft">
          <span>52분 녹음은 10분쯤 걸려요. 끝나면 알림으로 알려 드려요.</span>
          <a className="cn" href="#" onClick={stop}>
            취소
          </a>
          <Link className="go2" to="/projects">
            정리 시작
          </Link>
        </div>
      </div>
    </div>
  );
}
