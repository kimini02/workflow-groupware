import './ToneApprovalForms.css';

export default function ToneApprovalFormsPage() {
  return (
    <div className="pg-ToneApprovalForms pg-root">
      <h1>결재 양식 · 가운데 칸만 바뀌어요</h1>
      <p className="lead">
        결재 문서 화면(⑦-2c·2d)의 틀은 하나예요. 양식마다 <b>내용 칸</b>과 <b>판단 도움 상자</b>만 바꿔 끼워요.
      </p>
      <div className="sh">
        <span>
          <b>같음</b> 제목줄 · 올린 사람
        </span>
        <span>
          <b>같음</b> 결재 상자(의견·반려·승인 / 회수)
        </span>
        <span>
          <b>같음</b> 결재선 · 기록
        </span>
        <span className="v">
          <b>양식마다</b> 내용 칸 + 판단 도움
        </span>
      </div>
      <div className="g">
        <section className="cd">
          <div className="fm">
            <b>연차·반차 신청</b>
            <code>LEAVE</code>
          </div>
          <h3>연차 · 12/17–12/18</h3>
          <div className="by">강태오 올림</div>
          <dl className="kv">
            <dt>휴가 종류</dt>
            <dd>연차</dd>
            <dt>기간</dt>
            <dd>
              12/17(목) – 12/18(금) · <b>2일</b>
            </dd>
            <dt>사유</dt>
            <dd>개인 사유</dd>
            <dt>업무 인수자</dt>
            <dd>최희운</dd>
            <dt>남은 연차</dt>
            <dd>
              8일 → 승인하면 <b>6일</b>
            </dd>
          </dl>
          <div className="hp">
            <div className="hl">판단 도움 · 이 기간 우리 팀</div>
            <div className="g2">
              <div>
                <small>12/17 목</small>
                <b>휴가자 없음</b>
              </div>
              <div>
                <small>12/18 금</small>
                <b>휴가자 없음</b>
                <span>WF-17 마감</span>
              </div>
            </div>
          </div>
        </section>
        <section className="cd">
          <div className="fm">
            <b>출퇴근 정정</b>
            <code>ATTENDANCE_FIX</code>
          </div>
          <h3>출퇴근 정정 · 12/04</h3>
          <div className="by">강태오 올림</div>
          <dl className="kv">
            <dt>근무일</dt>
            <dd>12/04(금)</dd>
            <dt>출근</dt>
            <dd>10:14</dd>
            <dt>퇴근</dt>
            <dd>19:05</dd>
            <dt>결근</dt>
            <dd>아님</dd>
            <dt>사유</dt>
            <dd>퇴근할 때 앱이 멈춰서 못 찍었어요</dd>
          </dl>
          <div className="hp">
            <div className="hl">판단 도움 · 원래 기록과 바뀌는 것</div>
            <div className="cmp">
              <div className="h">
                <span></span>
                <span>원래</span>
                <span>고친 뒤</span>
              </div>
              <div>
                <span>출근</span>
                <span>10:14</span>
                <span>10:14</span>
              </div>
              <div className="ch">
                <span>퇴근</span>
                <span className="r">기록 없음</span>
                <span>
                  <b>19:05</b>
                </span>
              </div>
              <div className="ch">
                <span>근무 시간</span>
                <span>—</span>
                <span>
                  <b>7시간 51분</b>
                </span>
              </div>
            </div>
          </div>
        </section>
        <section className="cd">
          <div className="fm">
            <b>연장 근무 신청</b>
            <code>OVERTIME</code>
          </div>
          <h3>연장 근무 · 12/04</h3>
          <div className="by">정민우 올림</div>
          <dl className="kv">
            <dt>날짜</dt>
            <dd>12/04(금)</dd>
            <dt>시간</dt>
            <dd>
              19:00 – 21:00 · <b>2시간</b>
            </dd>
            <dt>사유</dt>
            <dd>결재 알림 배포 대응</dd>
          </dl>
          <div className="hp">
            <div className="hl">판단 도움 · 그 주 근무 시간 (11/30–12/6)</div>
            <div className="wk">
              <div className="bar">
                <i style={{ width: '79.5%' }}></i>
                <em style={{ left: '79.5%', width: '3.8%' }}></em>
              </div>
              <div className="lg">
                <span>
                  <b>41시간 20분</b> 일함
                </span>
                <span>+ 이 신청 2시간</span>
              </div>
              <p>승인하면 43시간 20분 · 주 52시간까지 8시간 40분 남아요</p>
            </div>
          </div>
        </section>
        <section className="cd">
          <div className="fm">
            <b>일반 품의</b>
            <code>GENERAL</code>
          </div>
          <h3>모니터 구매 품의 (27인치 2대)</h3>
          <div className="by">최희운 올림</div>
          <dl className="kv">
            <dt>금액</dt>
            <dd>
              <b>612,000원</b>
            </dd>
            <dt>내용</dt>
            <dd>1월 입사자 2명 자리용 27인치 모니터 2대. 기존 재고 없음 확인했어요.</dd>
          </dl>
          <div className="hp">
            <div className="hl">판단 도움 · 같이 볼 것</div>
            <div className="att">
              <span>견적서.pdf</span>
              <em>첨부는 향후 기능</em>
            </div>
            <p className="nt">금액에 따라 결재선이 늘어나는 규칙은 회사 설정에서 정해요.</p>
          </div>
        </section>
      </div>
      <div className="ft">
        입력 칸은 지금 앱의 양식 4개 그대로예요. 판단 도움 상자는 앱에 있는 기록(휴가·업무 마감·출퇴근·근무 시간)을 모아
        보여 주는 새 칸이에요.
      </div>
    </div>
  );
}
