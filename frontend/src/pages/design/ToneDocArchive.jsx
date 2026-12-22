import './ToneDocArchive.css';

const stop = (e) => e.preventDefault();

export default function ToneDocArchivePage() {
  return (
    <div className="pg-ToneDocArchive pg-root">
      <main className="main">
        <div className="hh">
          <h1>완료 문서 보관</h1>
          <span>서명이 끝난 문서는 잠겨서 고칠 수 없어요</span>
        </div>
        <div className="flt">
          <span className="dd">
            2026년 연봉계약서 <small>51건</small>
          </span>
          <span className="dd">부서 전체</span>
          <span className="sr">직원 이름 검색</span>
        </div>
        <div className="cols">
          <div>
            <div className="r th">
              <span>직원</span>
              <span>서명 완료</span>
              <span style={{ textAlign: 'right' }}>PDF</span>
            </div>
            <div className="r on">
              <div>
                <b>강태오</b>
                <small>플랫폼개발팀</small>
              </div>
              <span className="d">2025.12.03 09:46</span>
              <span className="v">받기</span>
            </div>
            <div className="r">
              <div>
                <b>정민우</b>
                <small>플랫폼개발팀</small>
              </div>
              <span className="d">2025.12.04 14:20</span>
              <span className="v">받기</span>
            </div>
            <div className="r">
              <div>
                <b>윤서아</b>
                <small>플랫폼개발팀</small>
              </div>
              <span className="d">2025.12.02 11:05</span>
              <span className="v">받기</span>
            </div>
            <div className="r">
              <div>
                <b>한도겸</b>
                <small>플랫폼개발팀</small>
              </div>
              <span className="d">2025.12.08 17:52</span>
              <span className="v">받기</span>
            </div>
            <div className="r">
              <div>
                <b>최희운</b>
                <small>플랫폼개발팀</small>
              </div>
              <span className="d">2025.12.01 16:31</span>
              <span className="v">받기</span>
            </div>
            <div className="r">
              <div>
                <b>박준서</b>
                <small>플랫폼개발팀</small>
              </div>
              <span className="d">2025.12.01 10:40</span>
              <span className="v">받기</span>
            </div>
            <div className="r">
              <div>
                <b>이서진</b>
                <small>디자인팀</small>
              </div>
              <span className="d">2025.12.05 09:12</span>
              <span className="v">받기</span>
            </div>
            <div className="r">
              <div>
                <b>김하은</b>
                <small>인사팀</small>
              </div>
              <span className="d">2025.12.01 10:15</span>
              <span className="v">받기</span>
            </div>
            <div className="cnt">
              <span>51건 · 2029년 12월 31일까지 보관해요</span>
              <div className="pages">
                <span className="on">1</span>
                <span>2</span>
                <span>3</span>
                <span>›</span>
              </div>
            </div>
          </div>
          <aside className="dp">
            <div className="dh">
              <small>2026년 연봉계약서</small>
              <h3>강태오 · 플랫폼개발팀</h3>
            </div>
            <div className="pdf">
              <div className="th2">
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <i></i>
                <b></b>
              </div>
              <div className="pf">
                <b>서명 완료 PDF</b>
                <span className="ok">✓ 서명 뒤 바뀌지 않았어요</span>
              </div>
              <div className="pa">
                <a href="#" onClick={stop}>
                  PDF 받기
                </a>
                <a className="g" href="#" onClick={stop}>
                  원본 HWP
                </a>
              </div>
            </div>
            <div className="lh">
              <h4>서명 기록</h4>
            </div>
            <ul className="tl2">
              <li>
                <time>12.01 10:02</time>
                <div>
                  김하은이 보냄<small>강태오에게 알림이 갔어요</small>
                </div>
              </li>
              <li>
                <time>12.03 09:41</time>
                <div>강태오가 처음 열어 봄</div>
              </li>
              <li>
                <time>12.03 09:44</time>
                <div>2쪽 끝까지 읽음</div>
              </li>
              <li className="k">
                <time>12.03 09:46</time>
                <div>
                  <b>강태오가 서명함</b>
                  <small>PDF를 만들고 잠갔어요</small>
                </div>
              </li>
            </ul>
            <div className="lh">
              <h4>서명 뒤에 본 사람</h4>
            </div>
            <ul className="tl2">
              <li>
                <time>2026.03.10</time>
                <div>김하은 · PDF 받음</div>
              </li>
              <li>
                <time>2026.11.20</time>
                <div>강태오 · 받은 문서에서 열어 봄</div>
              </li>
            </ul>
            <div className="ft">
              <a className="b" href="#" onClick={stop}>
                기록 PDF로 받기
              </a>
              <a href="#" onClick={stop}>
                확인값·접속 기록 보기 ›
              </a>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
