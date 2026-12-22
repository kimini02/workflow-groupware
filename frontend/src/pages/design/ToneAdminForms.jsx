import './ToneAdminForms.css';

const stop = (e) => e.preventDefault();

export default function ToneAdminFormsPage() {
  return (
    <div className="pg-ToneAdminForms pg-root">
      <main className="main">
        <div className="bc">
          <a href="#" onClick={stop}>
            결재 양식
          </a>{' '}
          ›
        </div>
        <div className="hh">
          <h1>출장 신청</h1>
          <span className="tg">작성 중</span>
          <div className="sp">
            <a className="o" href="#" onClick={stop}>
              직원 화면으로 미리보기
            </a>
            <a className="p" href="#" onClick={stop}>
              양식 게시
            </a>
          </div>
        </div>
        <div className="meta">
          <span>
            문서 번호 앞글자 <b>BT</b>
          </span>
          <span>
            쓸 수 있는 사람 <b>전 직원</b>
          </span>
          <span>
            지금 쓰는 양식 <b>연차·정정·연장·품의</b>
          </span>
        </div>
        <div className="cols">
          <div className="pl">
            <a className="ai" href="#" onClick={stop}>
              <b>AI로 초안 만들기</b>"출장 신청서 만들어 줘"처럼 쓰면 칸을 제안합니다
            </a>
            <h4>칸 추가</h4>
            <div className="pi">
              글 한 줄<span>+</span>
            </div>
            <div className="pi">
              긴 글<span>+</span>
            </div>
            <div className="pi">
              날짜·기간<span>+</span>
            </div>
            <div className="pi">
              금액<span>+</span>
            </div>
            <div className="pi">
              목록에서 고르기<span>+</span>
            </div>
            <div className="pi">
              사람 고르기<span>+</span>
            </div>
            <div className="pi">
              파일 첨부<span>+</span>
            </div>
          </div>
          <div className="pv">
            <div className="cap">직원이 보게 될 모습 · 칸을 끌어서 순서를 바꿉니다</div>
            <div className="doc">
              <h3>출장 신청</h3>
              <div className="f">
                <span className="gr">⋮⋮</span>
                <span className="ty">글 한 줄</span>
                <label>
                  출장지<em>*</em>
                </label>
                <div className="in">예: 부산 고객사</div>
              </div>
              <div className="f">
                <span className="gr">⋮⋮</span>
                <span className="ty">기간</span>
                <label>
                  출장 기간<em>*</em>
                </label>
                <div className="two">
                  <div className="in">시작일</div>
                  <div className="in">끝나는 날</div>
                </div>
              </div>
              <div className="f">
                <span className="gr">⋮⋮</span>
                <span className="ty">긴 글</span>
                <label>
                  출장 목적<em>*</em>
                </label>
                <div className="in tall">무엇을 하러 가는지 적어 주세요</div>
              </div>
              <div className="f on">
                <span className="gr">⋮⋮</span>
                <span className="ty">금액</span>
                <label>
                  예상 경비<em>*</em>
                </label>
                <div className="in">0 원</div>
                <div className="hint">교통비·숙박비를 합쳐 적어 주세요</div>
              </div>
              <div className="f">
                <span className="gr">⋮⋮</span>
                <span className="ty">사람 고르기</span>
                <label>동행자</label>
                <div className="in">사람 고르기</div>
              </div>
              <div className="f" style={{ marginBottom: '0' }}>
                <span className="gr">⋮⋮</span>
                <span className="ty">파일 첨부</span>
                <label>일정표</label>
                <div className="in">파일 올리기</div>
              </div>
            </div>
          </div>
          <aside className="rp">
            <section>
              <h4>선택한 칸 · 예상 경비</h4>
              <div className="kv">
                <span className="k">칸 이름</span>
                <span className="ip">예상 경비</span>
                <span className="k">종류</span>
                <span className="ip sel">금액 (원)</span>
                <span className="k">필수</span>
                <span className="tgl">
                  <i></i>꼭 적어야 합니다
                </span>
                <span className="k">안내 글</span>
                <span className="ip">교통비·숙박비를 합쳐 적어 주세요</span>
              </div>
            </section>
            <section>
              <h4>결재선</h4>
              <div className="st">
                <span className="n">1</span>
                <div>
                  <b>기안자의 부서장</b>
                  <small>결재</small>
                </div>
                <span className="x">✕</span>
              </div>
              <div className="st">
                <span className="n">2</span>
                <div>
                  <b>경영지원팀 서민재</b>
                  <small>결재 · 사람 지정</small>
                </div>
                <span className="x">✕</span>
              </div>
              <div className="st">
                <span className="n rf">참</span>
                <div>
                  <b>인사 담당</b>
                  <small>참조 · 역할</small>
                </div>
                <span className="x">✕</span>
              </div>
              <div className="add">
                <a href="#" onClick={stop}>
                  + 결재 단계
                </a>
                <a href="#" onClick={stop}>
                  + 참조
                </a>
              </div>
              <div className="cd">
                <b>+ 조건 추가</b> 예: 예상 경비가 100만 원을 넘으면 본부장을 더합니다
                <small>조건별 결재선은 앞으로 만들 기능입니다</small>
              </div>
            </section>
            <div className="op">
              <label>
                <span className="bx">✓</span>기안자가 결재선에 있으면 그 단계를 건너뜁니다
              </label>
              <label>
                <span className="bx">✓</span>같은 사람이 두 번 나오면 한 번만 결재합니다
              </label>
              <label>
                <span className="bx">✓</span>부서장이 없으면 상위 부서장에게 갑니다
              </label>
              <label>
                <span className="bx off"></span>기안자가 결재선을 고칠 수 있습니다
              </label>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
