import { Link } from 'react-router-dom';
import avatar from '@/assets/design/taeo-avatar.jpg';
import './ToneOrg.css';

const stop = (e) => e.preventDefault();

export default function ToneOrgPage() {
  return (
    <div className="pg-ToneOrg pg-root">
      <div className="top">
        <h1>조직도</h1>
        <span>주식회사 플로우랩 · 52명</span>
        <div className="vt">
          <a className="on" href="#" onClick={stop}>
            조직도
          </a>
          <Link to="/org-chart/list">목록</Link>
        </div>
        <div className="sq">이름·부서 검색</div>
        <span className="zm">− 100% +</span>
      </div>
      <div className="cvs">
        <div className="bx ceo" style={{ left: '620px', top: '26px', width: '200px', height: '60px' }}>
          <b>대표이사</b>
          <span>한지원</span>
        </div>
        <i className="ln" style={{ left: '720px', top: '86px', width: '1px', height: '24px' }}></i>
        <i className="ln" style={{ left: '270px', top: '110px', width: '901px', height: '1px' }}></i>
        <i className="ln c1" style={{ left: '270px', top: '110px', width: '1px', height: '24px' }}></i>
        <div className="bx hq c1" style={{ left: '170px', top: '134px', width: '200px', height: '60px' }}>
          <b>개발본부</b>
          <span>13명 · 본부장 권태민</span>
        </div>
        <i className="ln c2" style={{ left: '720px', top: '110px', width: '1px', height: '24px' }}></i>
        <div className="bx hq c2" style={{ left: '620px', top: '134px', width: '200px', height: '60px' }}>
          <b>사업본부</b>
          <span>25명 · 본부장 문수진</span>
        </div>
        <i className="ln c3" style={{ left: '1170px', top: '110px', width: '1px', height: '24px' }}></i>
        <div className="bx hq c3" style={{ left: '1070px', top: '134px', width: '200px', height: '60px' }}>
          <b>경영지원본부</b>
          <span>13명 · 본부장 장도윤</span>
        </div>
        <i className="ln c1" style={{ left: '270px', top: '194px', width: '1px', height: '24px' }}></i>
        <i className="ln c1" style={{ left: '180px', top: '218px', width: '181px', height: '1px' }}></i>
        <i className="ln c1" style={{ left: '180px', top: '218px', width: '1px', height: '22px' }}></i>
        <i className="ln c1" style={{ left: '360px', top: '218px', width: '1px', height: '22px' }}></i>
        <i className="ln c2" style={{ left: '720px', top: '194px', width: '1px', height: '24px' }}></i>
        <i className="ln c2" style={{ left: '540px', top: '218px', width: '361px', height: '1px' }}></i>
        <i className="ln c2" style={{ left: '540px', top: '218px', width: '1px', height: '22px' }}></i>
        <i className="ln c2" style={{ left: '720px', top: '218px', width: '1px', height: '22px' }}></i>
        <i className="ln c2" style={{ left: '900px', top: '218px', width: '1px', height: '22px' }}></i>
        <i className="ln c3" style={{ left: '1170px', top: '194px', width: '1px', height: '24px' }}></i>
        <i className="ln c3" style={{ left: '1080px', top: '218px', width: '181px', height: '1px' }}></i>
        <i className="ln c3" style={{ left: '1080px', top: '218px', width: '1px', height: '22px' }}></i>
        <i className="ln c3" style={{ left: '1260px', top: '218px', width: '1px', height: '22px' }}></i>
        <div className="bx c1 tm my" style={{ left: '100px', top: '240px', width: '160px', height: '92px' }}>
          <span className="tg">내 팀</span>
          <b>
            플랫폼개발팀<em>7</em>
          </b>
          <div className="lead">
            <span className="mi">박</span>팀장 박준서
          </div>
        </div>
        <div className="bx c1 tm" style={{ left: '280px', top: '240px', width: '160px', height: '92px' }}>
          <b>
            디자인팀<em>6</em>
          </b>
          <div className="lead">
            <span className="mi">송</span>팀장 송유나
          </div>
        </div>
        <div className="bx c2 tm" style={{ left: '460px', top: '240px', width: '160px', height: '92px' }}>
          <b>
            영업팀<em>12</em>
          </b>
          <div className="lead">
            <span className="mi">배</span>팀장 배정호
          </div>
        </div>
        <div className="bx c2 tm" style={{ left: '640px', top: '240px', width: '160px', height: '92px' }}>
          <b>
            마케팅팀<em>8</em>
          </b>
          <div className="lead">
            <span className="mi">노</span>팀장 노하린
          </div>
        </div>
        <div className="bx c2 tm" style={{ left: '820px', top: '240px', width: '160px', height: '92px' }}>
          <b>
            고객지원팀<em>5</em>
          </b>
          <div className="lead">
            <span className="mi">임</span>팀장 임재현
          </div>
        </div>
        <div className="bx c3 tm" style={{ left: '1000px', top: '240px', width: '160px', height: '92px' }}>
          <b>
            경영지원팀<em>9</em>
          </b>
          <div className="lead">
            <span className="mi">서</span>팀장 서민재
          </div>
        </div>
        <div className="bx c3 tm" style={{ left: '1180px', top: '240px', width: '160px', height: '92px' }}>
          <b>
            인사팀<em>4</em>
          </b>
          <div className="lead">
            <span className="mi">조</span>팀장 조은비
          </div>
        </div>
        <i className="ln c1" style={{ left: '180px', top: '332px', width: '1px', height: '18px' }}></i>
        <div className="mem" style={{ left: '100px', top: '350px', width: '160px' }}>
          <div className="mr on">
            <span className="mi">최</span>최희운<small>선임</small>
          </div>
          <div className="mr">
            <span className="mi">정</span>정민우<small>선임</small>
          </div>
          <div className="mr">
            <span className="mi">
              <img src={avatar} alt="" />
            </span>
            강태오<small>나</small>
          </div>
          <div className="mr">
            <span className="mi">윤</span>윤서아<small>사원</small>
          </div>
          <div className="mr">
            <span className="mi">한</span>한도겸<span className="of"></span>
            <small>사원</small>
          </div>
          <div className="mr">
            <span className="mi">오</span>오지훈<small>계약직</small>
          </div>
        </div>
        <div className="pc" style={{ left: '282px', top: '350px' }}>
          <div className="h">
            <span className="big">최</span>
            <div>
              <h3>
                최희운<span>선임</span>
              </h3>
              <div className="t2">플랫폼개발팀 · 개발본부</div>
            </div>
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
          </div>
          <div className="bt">
            <Link className="p" to="/chat">
              채팅하기
            </Link>
            <Link className="o" to="/calendar">
              일정 보기
            </Link>
          </div>
        </div>
        <div className="nt">
          부서를 누르면 팀원이 펼쳐져요 · 회색 점은 아직 출근 전이에요 · 부서와 부서장은 회사 설정의 부서 정보로
          그려져요
        </div>
      </div>
    </div>
  );
}
