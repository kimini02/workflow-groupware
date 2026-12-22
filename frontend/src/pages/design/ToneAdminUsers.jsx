import './ToneAdminUsers.css';

const stop = (e) => e.preventDefault();

export default function ToneAdminUsersPage() {
  return (
    <div className="pg-ToneAdminUsers pg-root">
      <main className="main">
        <div className="hh">
          <h1>사원</h1>
          <span>주식회사 플로우랩</span>
          <a className="add" href="#" onClick={stop}>
            + 사원 추가
          </a>
        </div>
        <div className="flt">
          <div className="seg">
            <span className="on">
              재직<b>52</b>
            </span>
            <span>
              휴직<b>1</b>
            </span>
            <span>
              퇴사<b>3</b>
            </span>
          </div>
          <span className="dd">부서 전체</span>
          <span className="ck">
            <span className="bx">✓</span>하위 부서 포함
          </span>
          <span className="sr">이름·이메일·사번 검색</span>
        </div>
        <div className="cols">
          <div>
            <div className="r th">
              <span>사번</span>
              <span>이름</span>
              <span>부서</span>
              <span>직급</span>
              <span>역할</span>
              <span>상태</span>
            </div>
            <div className="r on">
              <span className="id">FL-2026-052</span>
              <b>신예린</b>
              <span className="d">디자인팀</span>
              <span className="d">사원</span>
              <span className="d">사원</span>
              <span className="s wait">처음 로그인 전</span>
            </div>
            <div className="r">
              <span className="id">FL-2026-051</span>
              <b>배소율</b>
              <span className="d">디자인팀</span>
              <span className="d">사원</span>
              <span className="d">사원</span>
              <span className="s">재직</span>
            </div>
            <div className="r">
              <span className="id">FL-2025-044</span>
              <b>오지훈</b>
              <span className="d">플랫폼개발팀</span>
              <span className="d">사원</span>
              <span className="d">사원</span>
              <span className="s">재직</span>
            </div>
            <div className="r">
              <span className="id">FL-2024-031</span>
              <b>강태오</b>
              <span className="d">플랫폼개발팀</span>
              <span className="d">사원</span>
              <span className="d">사원</span>
              <span className="s">재직</span>
            </div>
            <div className="r">
              <span className="id">FL-2023-019</span>
              <b>윤서아</b>
              <span className="d">플랫폼개발팀</span>
              <span className="d">사원</span>
              <span className="d">사원</span>
              <span className="s">재직</span>
            </div>
            <div className="r">
              <span className="id">FL-2022-014</span>
              <b>김하은</b>
              <span className="d">인사팀</span>
              <span className="d">대리</span>
              <span className="d">인사 담당</span>
              <span className="s">재직</span>
            </div>
            <div className="r">
              <span className="id">FL-2021-008</span>
              <b>최희운</b>
              <span className="d">플랫폼개발팀</span>
              <span className="d">과장</span>
              <span className="d">사원</span>
              <span className="s">재직</span>
            </div>
            <div className="r">
              <span className="id">FL-2019-003</span>
              <b>박준서</b>
              <span className="d">플랫폼개발팀</span>
              <span className="d">팀장</span>
              <span className="d">팀장</span>
              <span className="s">재직</span>
            </div>
            <div className="r">
              <span className="id">FL-2017-001</span>
              <b>한지원</b>
              <span className="d">대표이사</span>
              <span className="d">관리소장</span>
              <span className="d">관리소장</span>
              <span className="s">재직</span>
            </div>
            <div className="cnt">
              <span>재직 52명 중 1–9 · 입사일 최근 순</span>
              <div className="pages">
                <span className="on">1</span>
                <span>2</span>
                <span>3</span>
                <span>›</span>
              </div>
            </div>
          </div>
          <aside className="dp">
            <h3>신예린</h3>
            <p className="sub">FL-2026-052 · 디자인팀 사원</p>
            <div className="lg">
              <b>아직 처음 로그인을 하지 않았습니다.</b>
              <br />
              12월 7일 09:10에 초대 메일을 보냈습니다.
              <br />
              <a href="#" onClick={stop}>
                초대 메일 다시 보내기
              </a>
            </div>
            <div className="fm">
              <span className="k">이메일</span>
              <span className="in">yerin.shin@flowlab.kr</span>
              <span className="k">입사일</span>
              <span className="in">2026. 12. 07</span>
              <span className="k">부서</span>
              <span className="in sel">디자인팀</span>
              <span className="k">직급</span>
              <span className="in sel">사원</span>
              <span className="k">역할</span>
              <span className="rl">
                <span className="on">사원</span>
                <span>팀장</span>
                <span>인사 담당</span>
                <span>관리소장</span>
              </span>
              <span className="k">상태</span>
              <span className="in sel">재직</span>
            </div>
            <p className="nt">역할을 바꾸면 다음 로그인부터 보이는 메뉴가 바뀝니다.</p>
            <div className="bt">
              <a className="g" href="#" onClick={stop}>
                퇴사 처리
              </a>
              <a className="o" href="#" onClick={stop}>
                취소
              </a>
              <a className="p" href="#" onClick={stop}>
                저장
              </a>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
