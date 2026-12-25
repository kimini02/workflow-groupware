import { Link } from 'react-router-dom';
import Flo from '@/components/assistant/Flo';
import './ToneAssistant.css';

const stop = (e) => e.preventDefault();

export default function ToneAssistantPage() {
  return (
    <div className="pg-ToneAssistant pg-root">
      <main className="main">
        <section className="chat">
          <Link className="tipb" to="/assistant">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9"></circle>
              <path d="M12 11v5M12 8h.01"></path>
            </svg>
            AI가 볼 수 있는 것
          </Link>
          <div className="th">
            <div className="day">12월 7일 월요일</div>
            <div className="q">
              <span>이번 주 우리 팀 휴가자 누구야?</span>
            </div>
            <div className="a">
              <span className="am">
                <Flo mood="calm" size={52} />
              </span>
              <div>
                <p>
                  이번 주(12/7–12/13) 플랫폼개발팀 휴가자는 <b>2명</b>이에요.
                </p>
                <div className="ft">
                  <div>
                    <span>최희운</span>
                    <span>오전 반차</span>
                    <span>12/9(수)</span>
                  </div>
                  <div>
                    <span className="me">강태오 (나)</span>
                    <span>연차</span>
                    <span>12/10(목) – 12/11(금)</span>
                  </div>
                </div>
                <div className="src">
                  승인된 휴가 기준 · 09:12 조회<Link to="/calendar">캘린더에서 보기 ›</Link>
                </div>
              </div>
            </div>
            <div className="q">
              <span>내 연차는 몇 개 남았어?</span>
            </div>
            <div className="a">
              <span className="am">
                <Flo mood="calm" size={52} />
              </span>
              <div>
                <p>
                  남은 연차는 <b>8일</b>이에요. 12/17–18 연차 2일이 승인 대기 중이라, 승인되면 6일이 남아요.
                </p>
                <div className="src">
                  <Link to="/attendance">내 연차 보기 ›</Link>
                </div>
              </div>
            </div>
            <div className="q">
              <span>22일 오후 반차 신청해 줘</span>
            </div>
            <div className="a">
              <span className="am">
                <Flo mood="calm" size={52} />
              </span>
              <div>
                <p>신청서 초안을 만들었어요. 내용을 확인하고 직접 올려 주세요.</p>
                <div className="card">
                  <h4>
                    휴가 신청 · 오후 반차
                    <a href="#" onClick={stop}>
                      고치기
                    </a>
                  </h4>
                  <dl>
                    <dt>날짜</dt>
                    <dd>12월 22일(화) 14:00 – 18:00</dd>
                    <dt>사용</dt>
                    <dd>연차 0.5일 · 남은 연차 8일 → 7.5일</dd>
                    <dt>결재</dt>
                    <dd>박준서 팀장</dd>
                    <dt>사유</dt>
                    <dd>
                      <em>비워 둠</em>
                    </dd>
                  </dl>
                  <div className="ok">
                    <span className="cb">
                      <svg viewBox="0 0 24 24">
                        <path d="M5 12l5 5 9-10"></path>
                      </svg>
                    </span>
                    내용을 확인했어요
                    <a href="#" onClick={stop}>
                      결재 올리기
                    </a>
                  </div>
                </div>
              </div>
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
      </main>
    </div>
  );
}
