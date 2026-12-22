import { Link } from 'react-router-dom';
import './ToneApprovalInbox.css';

const stop = (e) => e.preventDefault();

export default function ToneApprovalInboxPage() {
  return (
    <div className="pg-ToneApprovalInbox pg-root">
      <main className="main">
        <div className="crumb3">전자결재 › 결재함</div>
        <div className="tt">
          <h1>
            결재할 문서<span>4건</span>
          </h1>
          <div className="sch">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7"></circle>
              <path d="M20 20l-3.5-3.5"></path>
            </svg>
            제목, 올린 사람으로 찾기
          </div>
        </div>
        <div className="tabs">
          <span className="on">전체 4</span>
          <span>휴가 1</span>
          <span>근태 2</span>
          <span>품의 1</span>
        </div>
        <div className="tb3">
          <div className="tr3 th3">
            <span>양식</span>
            <span>제목</span>
            <span>결재선</span>
            <span>올린 사람</span>
            <span>올린 날</span>
            <span className="r3">기다림</span>
          </div>
          <Link className="tr3" to="/approvals/1">
            <span className="k3">연차</span>
            <span className="t3">
              <b>연차 · 12/17–12/18</b>
              <small>개인 사유 · 2일</small>
            </span>
            <span className="ln">
              <span className="ok">✓ 강태오</span>
              <i>›</i>
              <span className="me2">나</span>
              <i>›</i>
              <span className="wt">인사팀</span>
            </span>
            <span className="w3">강태오</span>
            <span className="d3">12.04</span>
            <span className="wt3 late3">3일째</span>
          </Link>
          <a className="tr3" href="#" onClick={stop}>
            <span className="k3">연장</span>
            <span className="t3">
              <b>연장 근무 · 12/04</b>
              <small>배포 대응 · 19:00–21:00</small>
            </span>
            <span className="ln">
              <span className="ok">✓ 정민우</span>
              <i>›</i>
              <span className="me2">나</span>
              <i>›</i>
              <span className="wt">인사팀</span>
            </span>
            <span className="w3">정민우</span>
            <span className="d3">12.05</span>
            <span className="wt3">2일째</span>
          </a>
          <a className="tr3" href="#" onClick={stop}>
            <span className="k3">품의</span>
            <span className="t3">
              <b>모니터 구매 품의 (27인치 2대)</b>
              <small>신규 입사자 자리 · 61만 원</small>
            </span>
            <span className="ln">
              <span className="ok">✓ 최희운</span>
              <i>›</i>
              <span className="me2">나</span>
              <i>›</i>
              <span className="wt">경영지원팀</span>
            </span>
            <span className="w3">최희운</span>
            <span className="d3">12.07</span>
            <span className="wt3">오늘</span>
          </a>
          <a className="tr3" href="#" onClick={stop}>
            <span className="k3">외근</span>
            <span className="t3">
              <b>외근 · 12/15 고객사 정기 점검</b>
              <small>판교 · 13:00–18:00</small>
            </span>
            <span className="ln">
              <span className="ok">✓ 윤서아</span>
              <i>›</i>
              <span className="me2">나</span>
            </span>
            <span className="w3">윤서아</span>
            <span className="d3">12.07</span>
            <span className="wt3">오늘</span>
          </a>
        </div>
        <p className="hint3">오래 기다린 순서예요. 문서를 열어 내용을 확인한 뒤 승인하거나 반려해요.</p>
        <h3 className="h3b">
          최근에 처리한 문서{' '}
          <a href="#" onClick={stop}>
            완료 전체 ›
          </a>
        </h3>
        <div className="tb3 dn3">
          <a className="tr3" href="#" onClick={stop}>
            <span className="k3">연차</span>
            <span className="t3">
              <b>반차 · 12/09 오전</b>
            </span>
            <span className="ln">
              <span className="ok">✓ 최희운</span>
              <i>›</i>
              <span className="ok">✓ 나</span>
              <i>›</i>
              <span className="ok">✓ 인사팀</span>
            </span>
            <span className="w3">최희운</span>
            <span className="d3">12.03</span>
            <span className="r3 st3">승인</span>
          </a>
          <a className="tr3" href="#" onClick={stop}>
            <span className="k3">정정</span>
            <span className="t3">
              <b>출퇴근 정정 · 12/03 퇴근 기록 누락</b>
            </span>
            <span className="ln">
              <span className="ok">✓ 강태오</span>
              <i>›</i>
              <span className="ok">✓ 나</span>
              <i>›</i>
              <span className="ok">✓ 인사팀</span>
            </span>
            <span className="w3">강태오</span>
            <span className="d3">12.04</span>
            <span className="r3 st3">승인</span>
          </a>
          <a className="tr3" href="#" onClick={stop}>
            <span className="k3">연장</span>
            <span className="t3">
              <b>연장 근무 · 11/27 배포 대응</b>
            </span>
            <span className="ln">
              <span className="ok">✓ 강태오</span>
              <i>›</i>
              <span className="no3">✕ 나</span>
            </span>
            <span className="w3">강태오</span>
            <span className="d3">11.27</span>
            <span className="r3 st3 rj">반려</span>
          </a>
        </div>
      </main>
    </div>
  );
}
