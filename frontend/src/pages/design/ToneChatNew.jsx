import { Link } from 'react-router-dom';
import './ToneChatNew.css';

const stop = (e) => e.preventDefault();

export default function ToneChatNewPage() {
  return (
    <div className="pg-ToneChatNew pg-root">
      <aside className="rm">
        <div className="rh">
          <h2>채팅</h2>
          <a href="#" onClick={stop}>
            + 새 채팅
          </a>
        </div>
        <div className="rs">이름·대화 검색</div>
        <div className="tb">
          <span className="on">전체</span>
          <span>안 읽음 12</span>
        </div>
        <div className="ro on">
          <span className="pi">최</span>
          <div>
            <b>
              최희운<small>선임</small>
            </b>
            <p>확인했어요. 22일 오후는 제가 볼게요.</p>
          </div>
          <div className="rt">
            09:41<span style={{ height: '20px' }}></span>
          </div>
        </div>
        <div className="ro">
          <span className="pi g">팀</span>
          <div>
            <b>
              플랫폼개발팀<small>7</small>
            </b>
            <p>박준서: 오늘 주간 회의 10시에 해요</p>
          </div>
          <div className="rt">
            09:05<em>5</em>
          </div>
        </div>
        <div className="ro">
          <span className="pi g">WF</span>
          <div>
            <b>
              그룹웨어 고도화<small>프로젝트</small>
            </b>
            <p>정민우: WF-14 검토 부탁드려요</p>
          </div>
          <div className="rt">
            어제<em>4</em>
          </div>
        </div>
        <div className="ro">
          <span className="pi">박</span>
          <div>
            <b>
              박준서<small>팀장</small>
            </b>
            <p>회의 끝나고 잠깐 이야기해요</p>
          </div>
          <div className="rt">
            어제<em>2</em>
          </div>
        </div>
        <div className="ro">
          <span className="pi">김</span>
          <div>
            <b>
              김하은<small>인사팀</small>
            </b>
            <p>연봉계약서 서명 부탁드려요</p>
          </div>
          <div className="rt">
            12/05<em>1</em>
          </div>
        </div>
        <div className="ro">
          <span className="pi">윤</span>
          <div>
            <b>
              윤서아<small>사원</small>
            </b>
            <p>넵 감사합니다!</p>
          </div>
          <div className="rt">
            12/04<span style={{ height: '20px' }}></span>
          </div>
        </div>
      </aside>
      <section className="cv">
        <div className="ch">
          <b>최희운</b>
          <span>선임 · 플랫폼개발팀</span>
          <span>
            <i className="dot"></i>근무 중
          </span>
          <div className="lk">
            <a href="#" onClick={stop}>
              파일
            </a>
            <a href="#" onClick={stop}>
              대화 검색
            </a>
          </div>
        </div>
        <div className="ms">
          <span className="dv">12월 7일 월요일</span>
          <div className="m">
            <span className="pi">최</span>
            <div>
              <div className="nm">최희운</div>
              <div className="bb">태오 님, 22일 오후 반차 업무 인수자로 저 넣으셨죠?</div>
            </div>
            <span className="tm">09:32</span>
          </div>
          <div className="m me">
            <div className="bb">네 맞아요! WF-17 배포 확인만 부탁드려요.</div>
            <span className="tm">
              <i>읽음</i>09:34
            </span>
          </div>
          <div className="m me">
            <div className="card">
              <small>업무 · WF-17 · 진행 중</small>
              <b>배포 체크리스트 점검</b>
              <p>마감 12월 22일(화) · 담당 강태오, 최희운</p>
              <Link to="/projects">업무 열기</Link>
            </div>
            <span className="tm">
              <i>읽음</i>09:34
            </span>
          </div>
          <div className="m">
            <span className="pi">최</span>
            <div>
              <div className="bb">체크리스트 파일은 어디 있어요?</div>
            </div>
            <span className="tm">09:38</span>
          </div>
          <div className="m me">
            <div className="fl">
              <i>XLSX</i>
              <div>
                <b>배포_체크리스트.xlsx</b>
                <small>24KB</small>
              </div>
            </div>
            <span className="tm">
              <i>읽음</i>09:40
            </span>
          </div>
          <div className="m">
            <span className="pi">최</span>
            <div>
              <div className="bb">확인했어요. 22일 오후는 제가 볼게요.</div>
            </div>
            <span className="tm">09:41</span>
          </div>
        </div>
        <div className="ip">
          <p>메시지 입력 · Enter로 보내기</p>
          <div className="ia">
            <a href="#" onClick={stop}>
              파일 첨부
            </a>
            <a href="#" onClick={stop}>
              업무 연결
            </a>
            <a className="sn" href="#" onClick={stop}>
              보내기
            </a>
          </div>
        </div>
      </section>
      <div className="dim"></div>
      <div className="md">
        <div className="mh">
          <h3>새 채팅</h3>
          <Link to="/chat">✕</Link>
        </div>
        <div className="sel">
          <span className="ch2">
            정민우<i>✕</i>
          </span>
          <span className="ch2">
            윤서아<i>✕</i>
          </span>
        </div>
        <div className="ms2">이름·부서 검색</div>
        <div className="ls">
          <div className="gp">
            <span className="ar">▾</span>
            <span className="cb part"></span>플랫폼개발팀<small>6</small>
          </div>
          <div className="pr">
            <span className="cb"></span>
            <span className="mi">박</span>박준서<small>팀장</small>
            <span className="st">
              <i className="dt"></i>근무 중
            </span>
          </div>
          <div className="pr">
            <span className="cb"></span>
            <span className="mi">최</span>최희운<small>선임</small>
            <span className="st">
              <i className="dt"></i>근무 중
            </span>
          </div>
          <div className="pr on">
            <span className="cb on">✓</span>
            <span className="mi">정</span>정민우<small>선임</small>
            <span className="st">
              <i className="dt"></i>근무 중
            </span>
          </div>
          <div className="pr on">
            <span className="cb on">✓</span>
            <span className="mi">윤</span>윤서아<small>사원</small>
            <span className="st">
              <i className="dt"></i>근무 중
            </span>
          </div>
          <div className="pr">
            <span className="cb"></span>
            <span className="mi">한</span>한도겸<small>사원</small>
            <span className="st off">
              <i className="dt"></i>출근 전
            </span>
          </div>
          <div className="pr">
            <span className="cb"></span>
            <span className="mi">오</span>오지훈<small>사원 · 계약직</small>
            <span className="st">
              <i className="dt"></i>근무 중
            </span>
          </div>
          <div className="gp cl">
            <span className="ar">▸</span>
            <span className="cb"></span>디자인팀<small>6</small>
          </div>
          <div className="gp cl">
            <span className="ar">▸</span>
            <span className="cb"></span>영업팀<small>12</small>
          </div>
          <div className="gp cl">
            <span className="ar">▸</span>
            <span className="cb"></span>마케팅팀<small>8</small>
          </div>
        </div>
        <div className="mf">
          <div className="rn">
            <span>방 이름</span>
            <div>WF-14 검토</div>
          </div>
          <p className="hint">한 명만 고르면 1:1 대화가 열려요</p>
          <div className="bt2">
            <Link className="o" to="/chat">
              취소
            </Link>
            <Link className="p" to="/chat">
              2명과 단체 방 만들기
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
