import { Link } from 'react-router-dom';
import avatar from '@/assets/design/taeo-avatar.jpg';
import './ToneOrgList.css';

const stop = (e) => e.preventDefault();

export default function ToneOrgListPage() {
  return (
    <div className="pg-ToneOrgList pg-root">
      <main className="main">
        <div className="cr">주식회사 플로우랩 › 개발본부 › 플랫폼개발팀</div>
        <div className="hh">
          <h1>플랫폼개발팀</h1>
          <span>7명 · 팀장 박준서</span>
          <div className="vt">
            <Link to="/org-chart">조직도</Link>
            <a className="on" href="#" onClick={stop}>
              목록
            </a>
          </div>
        </div>
        <div className="cols">
          <div className="lst">
            <div className="r th">
              <span></span>
              <span>이름</span>
              <span>이메일</span>
              <span>오늘</span>
            </div>
            <div className="r">
              <span className="pi">박</span>
              <div>
                <b>박준서</b>
                <span className="hd2">팀장</span>
              </div>
              <span className="m">junseo.park@flowlab.kr</span>
              <span className="s">
                <i className="dot"></i>근무 중
              </span>
            </div>
            <div className="r on">
              <span className="pi">최</span>
              <div>
                <b>최희운</b>
                <small>선임</small>
              </div>
              <span className="m">heeun.choi@flowlab.kr</span>
              <span className="s">
                <i className="dot"></i>근무 중
              </span>
            </div>
            <div className="r">
              <span className="pi">정</span>
              <div>
                <b>정민우</b>
                <small>선임</small>
              </div>
              <span className="m">minwoo.jung@flowlab.kr</span>
              <span className="s">
                <i className="dot"></i>근무 중
              </span>
            </div>
            <div className="r">
              <span className="pi">
                <img src={avatar} alt="" />
              </span>
              <div>
                <b>강태오</b>
                <small>사원 · 나</small>
              </div>
              <span className="m">taeo.kang@flowlab.kr</span>
              <span className="s">
                <i className="dot"></i>근무 중
              </span>
            </div>
            <div className="r">
              <span className="pi">윤</span>
              <div>
                <b>윤서아</b>
                <small>사원</small>
              </div>
              <span className="m">seoa.yoon@flowlab.kr</span>
              <span className="s">
                <i className="dot"></i>근무 중
              </span>
            </div>
            <div className="r">
              <span className="pi">한</span>
              <div>
                <b>한도겸</b>
                <small>사원</small>
              </div>
              <span className="m">dogyeom.han@flowlab.kr</span>
              <span className="s off">
                <i className="dot"></i>출근 전
              </span>
            </div>
            <div className="r">
              <span className="pi">오</span>
              <div>
                <b>오지훈</b>
                <small>사원 · 계약직</small>
              </div>
              <span className="m">jihoon.oh@flowlab.kr</span>
              <span className="s">
                <i className="dot"></i>근무 중
              </span>
            </div>
          </div>
          <aside className="pf">
            <div className="big">최</div>
            <h3>
              최희운<span>선임</span>
            </h3>
            <div className="tm">플랫폼개발팀 · 개발본부</div>
            <div className="bt">
              <Link className="p" to="/chat">
                채팅하기
              </Link>
              <Link className="o" to="/calendar">
                일정 보기
              </Link>
            </div>
            <div className="kv">
              <span className="k">오늘</span>
              <span>
                <i className="dot"></i>근무 중
              </span>
              <span className="k">이메일</span>
              <span>heeun.choi@flowlab.kr</span>
              <span className="k">입사일</span>
              <span>2021년 3월 2일</span>
              <span className="k">함께 하는 일</span>
              <span>
                <Link to="/projects">그룹웨어 고도화</Link>
              </span>
            </div>
            <p className="nt">오늘 상태는 출근 기록과 승인된 휴가로만 보여 줘요. 휴가 사유는 보이지 않아요.</p>
          </aside>
        </div>
      </main>
    </div>
  );
}
