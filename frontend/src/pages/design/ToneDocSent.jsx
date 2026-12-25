import { Link } from 'react-router-dom';
import './ToneDocSent.css';

const stop = (e) => e.preventDefault();

export default function ToneDocSentPage() {
  return (
    <div className="pg-ToneDocSent pg-root">
      <main className="main">
        <div className="hd8">
          <h1>보낸 문서</h1>
          <div className="seg8">
            <span className="on">
              진행 중 <b>4</b>
            </span>
            <span>
              예약 <b>1</b>
            </span>
            <span>
              완료 <b>12</b>
            </span>
            <span>
              회수 <b>1</b>
            </span>
          </div>
          <div className="sr8">문서 이름 검색</div>
        </div>
        <div className="cols8">
          <section>
            <div className="r8 th8">
              <span>문서</span>
              <span>보낸 날</span>
              <span>마감</span>
              <span>서명</span>
              <span>남은 사람</span>
            </div>
            <div className="r8 on">
              <div>
                <b>2027년 연봉계약서</b>
                <small>전 직원 52명 · 이름·부서·연봉 자동 입력</small>
              </div>
              <span>12/01</span>
              <span>
                12/11<em className="">4일 남음</em>
              </span>
              <div className="pg8">
                <div className="bar8">
                  <i style={{ width: '73%' }}></i>
                </div>
                <span>
                  <b>38</b> / 52
                </span>
              </div>
              <span className="ms8">14명</span>
            </div>
            <div className="r8">
              <div>
                <b>보안서약서</b>
                <small>12월 입사자 2명</small>
              </div>
              <span>12/04</span>
              <span>
                12/09<em className="">2일 남음</em>
              </span>
              <div className="pg8">
                <div className="bar8">
                  <i style={{ width: '50%' }}></i>
                </div>
                <span>
                  <b>1</b> / 2
                </span>
              </div>
              <span className="ms8">1명</span>
            </div>
            <div className="r8">
              <div>
                <b>개인정보 수집·이용 동의서</b>
                <small>전 직원 52명</small>
              </div>
              <span>11/24</span>
              <span>
                12/05<em className="late">2일 지남</em>
              </span>
              <div className="pg8">
                <div className="bar8">
                  <i style={{ width: '96%' }}></i>
                </div>
                <span>
                  <b>50</b> / 52
                </span>
              </div>
              <span className="ms8">2명</span>
            </div>
            <div className="r8">
              <div>
                <b>재택근무 운영 동의서</b>
                <small>플랫폼개발팀 6명</small>
              </div>
              <span>12/07</span>
              <span>
                12/14<em className="">7일 남음</em>
              </span>
              <div className="pg8">
                <div className="bar8">
                  <i style={{ width: '0%' }}></i>
                </div>
                <span>
                  <b>0</b> / 6
                </span>
              </div>
              <span className="ms8">6명</span>
            </div>
            <div className="rs8">
              <span className="kd8">예약</span>
              <b>2027년 근로계약서 (계약직)</b>
              <span>계약직 4명 · 12/15(화) 09:00에 보내요</span>
              <Link to="/edocs/send">예약 바꾸기</Link>
            </div>
          </section>
          <aside className="dp8">
            <div className="dh8">
              <small>12/01 보냄 · 마감 12/11</small>
              <h3>2027년 연봉계약서</h3>
            </div>
            <div className="big8">
              <b>38</b>
              <span>/ 52명 서명</span>
            </div>
            <div className="bar8 lg">
              <i style={{ width: '73%' }}></i>
            </div>
            <div className="sm8">
              <span>
                안 읽음 <b>9</b>
              </span>
              <span>
                읽고 서명 전 <b>5</b>
              </span>
              <span>
                서명 완료 <b>38</b>
              </span>
            </div>
            <div className="lh8">
              <h4>아직 서명 안 한 사람 14</h4>
              <a href="#" onClick={stop}>
                전체 보기
              </a>
            </div>
            <div className="p8">
              <b>강태오</b>
              <span>플랫폼개발팀</span>
              <em className="rd">읽음 · 12/05</em>
            </div>
            <div className="p8">
              <b>정민우</b>
              <span>플랫폼개발팀</span>
              <em className="nr">안 읽음</em>
            </div>
            <div className="p8">
              <b>윤서아</b>
              <span>디자인팀</span>
              <em className="rd">읽음 · 12/03</em>
            </div>
            <div className="p8">
              <b>한도겸</b>
              <span>영업팀</span>
              <em className="nr">안 읽음</em>
            </div>
            <div className="p8">
              <b>이서진</b>
              <span>경영지원팀</span>
              <em className="nr">안 읽음</em>
            </div>
            <div className="more8">9명 더</div>
            <a className="ra8" href="#" onClick={stop}>
              14명에게 다시 알림
            </a>
            <p className="rn8">마지막 알림 12/04 · 마감 하루 전에는 자동으로 한 번 더 보내요</p>
            <div className="dl8">
              <a href="#" onClick={stop}>
                문서 미리보기
              </a>
              <a href="#" onClick={stop}>
                보내기 취소(회수)
              </a>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
