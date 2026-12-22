import { Link } from 'react-router-dom';
import './ToneNoticeView.css';

const stop = (e) => e.preventDefault();

export default function ToneNoticeViewPage() {
  return (
    <div className="pg-ToneNoticeView pg-root">
      <main className="main">
        <div className="crumb">
          <span>공지사항 › 인사</span>
          <Link className="bk" to="/notices">
            목록
          </Link>
        </div>
        <div className="hd2">
          <h1>
            <span className="tag">필독</span>2026년 연말정산 서류 제출 안내 (12/18까지)
          </h1>
          <div className="meta">
            <span>
              <b>김하은</b> · 인사팀
            </span>
            <span>2026.12.05 14:20</span>
            <span>조회 241</span>
          </div>
        </div>
        <div className="art">
          <p>
            안녕하세요, 인사팀입니다.
            <br />
            2026년 귀속 연말정산 서류 제출 일정을 안내드립니다.
          </p>
          <ol>
            <li>제출 기간: 12월 8일(화) ~ 12월 18일(금) 18:00</li>
            <li>제출 방법: 첨부한 신청서를 작성해 국세청 간소화 자료(PDF)와 함께 인사팀 메일로 보내 주세요.</li>
            <li>대상: 전 직원 (올해 중간 입사자는 이전 근무지 서류 포함)</li>
          </ol>
          <p className="note">
            ※ 기한이 지나 낸 서류는 이번 정산에 반영되지 않을 수 있습니다.
            <br />
            문의: 인사팀 김하은 (내선 2140)
          </p>
        </div>
        <div className="files">
          <div>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.7 17.2a1.7 1.7 0 01-2.4-2.4L15 7"></path>
            </svg>
            2026_연말정산_신청서.hwp<span>48KB</span>
          </div>
          <div>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.7 17.2a1.7 1.7 0 01-2.4-2.4L15 7"></path>
            </svg>
            연말정산_제출_체크리스트.pdf<span>212KB</span>
          </div>
        </div>
        <section className="cm">
          <h3>
            댓글<span>3</span>
          </h3>
          <div className="c1">
            <a className="rp" href="#" onClick={stop} aria-label="답글" title="답글">
              <svg viewBox="0 0 24 24">
                <path d="M10 8L5 12.5 10 17"></path>
                <path d="M5 12.5h9a5 5 0 015 5V19"></path>
              </svg>
            </a>
            <div className="who">
              최희운<small>플랫폼개발팀 · 12.05 15:02</small>
            </div>
            <p>올해 7월에 입사했는데 이전 회사 원천징수영수증도 같이 내면 되나요?</p>
          </div>
          <div className="c1 re">
            <svg className="arr" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 4v8a4 4 0 004 4h8"></path>
              <path d="M15 13l3 3-3 3"></path>
            </svg>
            <div className="who">
              김하은<em>작성자</em>
              <small>인사팀 · 12.05 15:40</small>
            </div>
            <p>네, 이전 근무지 원천징수영수증도 함께 보내 주세요.</p>
          </div>
          <div className="c1">
            <a className="rp" href="#" onClick={stop} aria-label="답글" title="답글">
              <svg viewBox="0 0 24 24">
                <path d="M10 8L5 12.5 10 17"></path>
                <path d="M5 12.5h9a5 5 0 015 5V19"></path>
              </svg>
            </a>
            <div className="who">
              정민우<small>영업1팀 · 12.06 09:12</small>
            </div>
            <p>신청서가 hwp 파일만 있는데 워드 파일도 올려 주실 수 있을까요?</p>
          </div>
          <div className="inp">
            <div>댓글 남기기</div>
            <a href="#" onClick={stop}>
              등록
            </a>
          </div>
        </section>
        <div className="nav2">
          <div>
            <span>이전 글</span>
            <a href="#" onClick={stop}>
              사내 보안 점검에 따른 PC 보안 업데이트 설치 요청
            </a>
            <em>12.03</em>
          </div>
          <div>
            <span>다음 글</span>
            <a href="#" onClick={stop}>
              12월 24일 오후 반일 근무 안내
            </a>
            <em>12.01</em>
          </div>
        </div>
      </main>
    </div>
  );
}
