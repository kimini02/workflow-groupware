import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { orgChartApi } from '@/api/orgChart';
import { PageLoader, EmptyState } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import { dateKo, useOrgChart } from './useOrgChart';
import '@/pages/design/ToneOrg.css';

const SLOT = 180;
const LEFT0 = 100;
const TEAM_TOP = 240;
const MEM_TOP = 350;

function Face({ m }) {
  return <span className="mi">{m.avatarUrl ? <img src={m.avatarUrl} alt="" /> : m.name.slice(0, 1)}</span>;
}

/** 조직도 (시안 ⑦-12): 대표이사 → 본부 → 팀 그림. 팀을 누르면 팀원이 펼쳐지고, 사람을 누르면 카드가 열려요. */
export default function OrgChartPage() {
  const { data, missing, error } = useOrgChart();
  const [openId, setOpenId] = useState(null);
  const [selId, setSelId] = useState(null);
  const [card, setCard] = useState(null);
  const [q, setQ] = useState('');
  const [zoom, setZoom] = useState(100);

  const teams = useMemo(() => (data ? data.divisions.flatMap((d, di) => d.teams.map((t) => ({ ...t, di }))) : []), [data]);
  const listOf = (t) => t.members.filter((m) => m.name !== t.head?.name);

  // 처음에는 내 팀을 펼치고 첫 팀원을 보여 줍니다.
  useEffect(() => {
    if (!data || openId) return;
    const mine = teams.find((t) => t.mine) || teams[0];
    if (mine) {
      setOpenId(mine.id);
      setSelId(listOf(mine)[0]?.id ?? null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  useEffect(() => {
    if (!selId) {
      setCard(null);
      return undefined;
    }
    let alive = true;
    orgChartApi
      .member(selId)
      .then((r) => alive && setCard(r))
      .catch(() => alive && setCard(null));
    return () => {
      alive = false;
    };
  }, [selId]);

  if (missing) return <ComingSoon name="조직도" />;
  if (error) return <EmptyState title={error} />;
  if (!data) return <PageLoader />;

  const width = Math.max(1440, LEFT0 + SLOT * teams.length + 100);
  const teamLeft = (i) => LEFT0 + SLOT * i;
  const slotOf = (id) => teams.findIndex((t) => t.id === id);
  const spans = data.divisions.map((dv) => {
    const idx = teams.map((t, i) => (t.di === data.divisions.indexOf(dv) ? i : -1)).filter((i) => i >= 0);
    const l = teamLeft(idx[0]);
    const r = teamLeft(idx[idx.length - 1]) + 160;
    return { l, r, cx: (l + r) / 2, first: teamLeft(idx[0]) + 80, last: teamLeft(idx[idx.length - 1]) + 80, idx };
  });
  const cx = (spans[0].cx + spans[spans.length - 1].cx) / 2;
  const L = (cls, left, top, w, h) => <i key={`${cls}-${left}-${top}-${w}-${h}`} className={`ln ${cls}`} style={{ left, top, width: w, height: h }} />;

  const lines = [L('', cx, 86, 1, 24), L('', spans[0].cx, 110, spans[spans.length - 1].cx - spans[0].cx + 1, 1)];
  data.divisions.forEach((dv, i) => {
    const c = `c${(i % 3) + 1}`;
    const s = spans[i];
    lines.push(L(c, s.cx, 110, 1, 24), L(c, s.cx, 194, 1, 24));
    lines.push(L(c, s.first, 218, s.last - s.first + 1, 1));
    s.idx.forEach((ti) => lines.push(L(c, teamLeft(ti) + 80, 218, 1, 22)));
  });

  const open = teams.find((t) => t.id === openId);
  const openIdx = open ? slotOf(open.id) : -1;
  const cardLeft = openIdx >= 0 && teamLeft(openIdx) + 182 + 340 > width ? teamLeft(openIdx) - 342 : openIdx >= 0 ? teamLeft(openIdx) + 182 : 0;

  const choose = (t) => {
    if (t.id === openId) {
      setOpenId(null);
      setSelId(null);
      return;
    }
    setOpenId(t.id);
    setSelId(listOf(t)[0]?.id ?? null);
  };

  const find = (text) => {
    setQ(text);
    const k = text.trim();
    if (!k) return;
    const byTeam = teams.find((t) => t.name.includes(k));
    if (byTeam) {
      setOpenId(byTeam.id);
      setSelId(listOf(byTeam)[0]?.id ?? null);
      return;
    }
    for (const t of teams) {
      const m = listOf(t).find((x) => x.name.includes(k));
      if (m) {
        setOpenId(t.id);
        setSelId(m.id);
        return;
      }
    }
  };

  return (
    <div className="pg-ToneOrg pg-root">
      <div className="top">
        <h1>조직도</h1>
        <span>
          {data.company.name} · {data.company.count}명
        </span>
        <div className="vt">
          <a className="on" href="#" onClick={(e) => e.preventDefault()}>
            조직도
          </a>
          <Link to="/org-chart/list">목록</Link>
        </div>
        <input className="sq" value={q} onChange={(e) => find(e.target.value)} placeholder="이름·부서 검색" aria-label="이름·부서 검색" />
        <span className="zm">
          <span role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => setZoom((z) => Math.max(50, z - 10))}>
            −
          </span>{' '}
          {zoom}%{' '}
          <span role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => setZoom((z) => Math.min(150, z + 10))}>
            +
          </span>
        </span>
      </div>
      <div className="cvs" style={{ overflow: 'auto' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, width, height: '100%', minHeight: 620, transform: `scale(${zoom / 100})`, transformOrigin: '0 0' }}>
          <div className="bx ceo" style={{ left: cx - 100, top: 26, width: 200, height: 60 }}>
            <b>{data.ceo.title}</b>
            <span>{data.ceo.name}</span>
          </div>
          {lines}
          {data.divisions.map((dv, i) => (
            <div key={dv.id} className={`bx hq c${(i % 3) + 1}`} style={{ left: spans[i].cx - 100, top: 134, width: 200, height: 60 }}>
              <b>{dv.name}</b>
              <span>
                {dv.count}명{dv.head ? ` · 본부장 ${dv.head.name}` : ''}
              </span>
            </div>
          ))}
          {teams.map((t, i) => (
            <div
              key={t.id}
              className={`bx c${(t.di % 3) + 1} tm${t.mine ? ' my' : ''}`}
              style={{ left: teamLeft(i), top: TEAM_TOP, width: 160, height: 92, cursor: 'pointer' }}
              role="button"
              tabIndex={0}
              onClick={() => choose(t)}
            >
              {t.mine && <span className="tg">내 팀</span>}
              <b>
                {t.name}
                <em>{t.count}</em>
              </b>
              {t.head && (
                <div className="lead">
                  <span className="mi">{t.head.name.slice(0, 1)}</span>
                  {t.head.title} {t.head.name}
                </div>
              )}
            </div>
          ))}
          {open && (
            <>
              <i className={`ln c${(teams[openIdx].di % 3) + 1}`} style={{ left: teamLeft(openIdx) + 80, top: 332, width: 1, height: 18 }} />
              <div className="mem" style={{ left: teamLeft(openIdx), top: MEM_TOP, width: 160 }}>
                {listOf(open).map((m) => (
                  <div key={m.id} className={`mr${m.id === selId ? ' on' : ''}`} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => setSelId(m.id)}>
                    <Face m={m} />
                    {m.name}
                    {!m.present && <span className="of" />}
                    <small>{m.me ? '나' : m.contract ? '계약직' : m.position}</small>
                  </div>
                ))}
              </div>
            </>
          )}
          {open && card && (
            <div className="pc" style={{ left: cardLeft, top: MEM_TOP }}>
              <div className="h">
                <span className="big">{card.avatarUrl ? <img src={card.avatarUrl} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} /> : card.name.slice(0, 1)}</span>
                <div>
                  <h3>
                    {card.name}
                    <span>{card.position}</span>
                  </h3>
                  <div className="t2">
                    {card.department} · {card.division}
                  </div>
                </div>
              </div>
              <div className="kv">
                <span className="k">오늘</span>
                <span style={card.present ? undefined : { color: '#8b95a1' }}>
                  <i className="dot" style={card.present ? undefined : { background: '#c9d0d8' }} />
                  {card.present ? '근무 중' : '출근 전'}
                </span>
                <span className="k">이메일</span>
                <span>{card.email}</span>
                <span className="k">입사일</span>
                <span>{dateKo(card.hireDate)}</span>
              </div>
              <div className="bt">
                <Link className="p" to={card.me ? '/chat' : `/chat?with=${card.id}`}>
                  채팅하기
                </Link>
                <Link className="o" to="/calendar">
                  일정 보기
                </Link>
              </div>
            </div>
          )}
        </div>
        <div className="nt">
          부서를 누르면 팀원이 펼쳐져요 · 회색 점은 아직 출근 전이에요 · 부서와 부서장은 회사 설정의 부서 정보로 그려져요
        </div>
      </div>
    </div>
  );
}
