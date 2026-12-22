import { Link } from 'react-router-dom';
import './ToneMeetingDraft.css';

const stop = (e) => e.preventDefault();

export default function ToneMeetingDraftPage() {
  return (
    <div className="pg-ToneMeetingDraft pg-root">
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
        <div className="dh">
          <div>
            <Link className="bk2" to="/projects">
              ‹ 회의록
            </Link>
            <h2>
              디자인 리뷰 <span className="dr">AI 초안 · 확인 전</span>
            </h2>
            <div className="mmeta">
              <span>12월 7일(월) 14:00</span>
              <span>참석 강태오, 최희운, 윤서아</span>
              <a className="lk6" href="#" onClick={stop}>
                ▶ 녹음 듣기 52분
              </a>
              <a className="lk6" href="#" onClick={stop}>
                받아쓴 글 보기 ›
              </a>
            </div>
          </div>
          <div className="acts">
            <a className="cn" href="#" onClick={stop}>
              초안 버리기
            </a>
            <a className="go2" href="#" onClick={stop}>
              확인하고 저장
            </a>
          </div>
        </div>
        <div className="dv">
          <section className="dfx">
            <p className="tip">
              AI가 만든 초안이에요. 고칠 곳을 누르면 바로 고칠 수 있어요. 오른쪽 시각을 누르면 그 부분의 받아쓴 글이
              열려요.
            </p>
            <dl className="kv5">
              <dt>요약</dt>
              <dd>
                <div className="area">
                  모바일 출근 버튼은 위로 옮기고 키우기로 했어요. 캘린더 색은 연차·외근 두 가지로 줄이고, 반차는
                  줄무늬로 구분해요. 다음 리뷰는 12/14예요.
                </div>
                <a className="redo" href="#" onClick={stop}>
                  AI로 다시 요약
                </a>
              </dd>
              <dt>정한 것</dt>
              <dd>
                <div className="row5">
                  <span className="n5">1</span>
                  <div className="fld">출근 버튼을 화면 위쪽으로 옮기고 크기를 키워요.</div>
                  <a className="ts" href="#" onClick={stop}>
                    05:12
                  </a>
                  <span className="del" aria-label="지우기">
                    ✕
                  </span>
                </div>
                <div className="row5 edit">
                  <span className="n5">2</span>
                  <div className="fld">
                    캘린더 색은 연차·외근 두 가지, 반차는 연차 색에 줄무늬<i className="cur"></i>
                  </div>
                  <a className="ts" href="#" onClick={stop}>
                    12:05
                  </a>
                  <span className="del" aria-label="지우기">
                    ✕
                  </span>
                </div>
                <div className="row5">
                  <span className="n5">3</span>
                  <div className="fld">다음 리뷰는 12월 14일(월) 14:00</div>
                  <a className="ts" href="#" onClick={stop}>
                    48:20
                  </a>
                  <span className="del" aria-label="지우기">
                    ✕
                  </span>
                </div>
                <a className="add5" href="#" onClick={stop}>
                  + 정한 것 추가
                </a>
              </dd>
              <dt>할 일</dt>
              <dd>
                <div className="hd5">
                  <span>업무로 만들 것만 체크</span>
                  <span>담당</span>
                  <span>마감</span>
                  <span></span>
                  <span></span>
                </div>
                <div className="row5 tk5">
                  <span className="cb">
                    <svg viewBox="0 0 24 24">
                      <path d="M5 12l5 5 9-10"></path>
                    </svg>
                  </span>
                  <div className="fld">출근 버튼 위치 시안 2개</div>
                  <span className="sel">최희운 ▾</span>
                  <span className="sel">12/11 ▾</span>
                  <a className="ts" href="#" onClick={stop}>
                    31:48
                  </a>
                  <span className="del" aria-label="지우기">
                    ✕
                  </span>
                </div>
                <div className="row5 tk5">
                  <span className="cb">
                    <svg viewBox="0 0 24 24">
                      <path d="M5 12l5 5 9-10"></path>
                    </svg>
                  </span>
                  <div className="fld">캘린더 반차 줄무늬 적용</div>
                  <span className="sel">강태오 ▾</span>
                  <span className="sel empty">마감 ▾</span>
                  <a className="ts" href="#" onClick={stop}>
                    12:05
                  </a>
                  <span className="del" aria-label="지우기">
                    ✕
                  </span>
                </div>
                <div className="row5 tk5 off">
                  <span className="cb0"></span>
                  <div className="fld">다음 리뷰 일정 등록</div>
                  <span className="sel">강태오 ▾</span>
                  <span className="sel">12/14 ▾</span>
                  <a className="ts" href="#" onClick={stop}>
                    48:20
                  </a>
                  <span className="del" aria-label="지우기">
                    ✕
                  </span>
                </div>
                <a className="add5" href="#" onClick={stop}>
                  + 할 일 추가
                </a>
                <p className="nt">마감이 비어 있는 할 일이 1개 있어요.</p>
              </dd>
            </dl>
          </section>
        </div>
      </main>
    </div>
  );
}
