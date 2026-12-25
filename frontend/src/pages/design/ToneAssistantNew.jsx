import Flo from '@/components/assistant/Flo';
import './ToneAssistantNew.css';

const stop = (e) => e.preventDefault();

export default function ToneAssistantNewPage() {
  return (
    <div className="pg-ToneAssistantNew pg-root">
      <main className="main">
        <section className="chat">
          <div className="th emp">
            <Flo mood="hello" size={180} />
            <h2>태오 님, 뭐가 궁금하세요?</h2>
            <p>근태·연차·결재·팀 휴가를 물어보면 WorkFlow 기록에서 찾아 드려요.</p>
            <div className="chips2">
              <a href="#" onClick={stop}>
                내가 결재할 문서 있어?
              </a>
              <a href="#" onClick={stop}>
                이번 주 팀 휴가자
              </a>
              <a href="#" onClick={stop}>
                남은 연차
              </a>
              <a href="#" onClick={stop}>
                12월 남은 공휴일
              </a>
            </div>
          </div>
          <div className="box">
            <div className="ph">궁금한 걸 물어보세요</div>
            <div className="bt">
              <small>숫자는 WorkFlow 기록에서 가져와요</small>
              <span className="send">
                <svg viewBox="0 0 24 24">
                  <path d="M12 19V5M6 11l6-6 6 6"></path>
                </svg>
              </span>
            </div>
          </div>
        </section>
        <aside className="rc">
          <div className="tiph">
            <b>도움말</b>
            <a href="#" onClick={stop} aria-label="도움말 닫기">
              ✕
            </a>
          </div>
          <div className="sec" style={{ marginTop: '0' }}>
            <h3>AI가 볼 수 있는 것</h3>
            <ul className="see">
              <li>내 근태·연차</li>
              <li>내가 결재할 문서</li>
              <li>
                우리 부서 휴가자<small>승인된 휴가만, 사유는 빼고</small>
              </li>
              <li>회사 일정·공휴일</li>
            </ul>
          </div>
          <div className="sec">
            <h3>볼 수 없는 것</h3>
            <ul className="see no">
              <li>다른 사람의 근태 기록</li>
              <li>휴가·결재 사유</li>
              <li>급여</li>
            </ul>
          </div>
          <div className="keep">질문만 기록하고, 답 내용은 저장하지 않아요. 결재 올리기·승인은 AI가 하지 않아요.</div>
        </aside>
      </main>
    </div>
  );
}
