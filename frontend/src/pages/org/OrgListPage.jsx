import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { orgChartApi } from '@/api/orgChart';
import { EmptyState, PageLoader } from '@/components/ui';
import ComingSoon from '@/components/ui/ComingSoon';
import { dateKo, useOrgChart } from './useOrgChart';
import '@/pages/design/ToneOrgList.css';

function Face({ m }) {
  return <span className="pi">{m.avatarUrl ? <img src={m.avatarUrl} alt="" /> : m.name.slice(0, 1)}</span>;
}

/** 조직도 목록 (시안 ⑦-12b): 고른 부서의 사람 목록과 오른쪽 프로필 카드 */
export default function OrgListPage() {
  const { data, missing, error } = useOrgChart();
  const [params] = useSearchParams();
  const [selId, setSelId] = useState(null);
  const [card, setCard] = useState(null);

  const q = (params.get('q') || '').trim();
  const dept = params.get('dept');

  const view = useMemo(() => {
    if (!data) return null;
    const teams = data.divisions.flatMap((d) => d.teams.map((t) => ({ ...t, division: d })));
    const ceo = data.ceo.id ? { ...data.ceo, position: '대표이사', contract: false, me: false } : null;
    const withTeam = (t) => t.members.map((m) => ({ ...m, team: t.name, division: t.division.name, isHead: m.name === t.head?.name }));
    const everyone = [...(ceo ? [{ ...ceo, team: data.company.name, division: '', isHead: false }] : []), ...teams.flatMap(withTeam)];
    let rows;
    let crumb;
    let title;
    let sub;
    if (q) {
      rows = everyone.filter((m) => m.name.includes(q) || m.team.includes(q) || m.email.includes(q));
      crumb = [data.company.name];
      title = '검색 결과';
      sub = `${q} · ${rows.length}명`;
    } else if (dept === 'all') {
      rows = everyone;
      crumb = [data.company.name];
      title = data.company.name;
      sub = `${rows.length}명`;
    } else if (dept === 'ceo') {
      rows = everyone.filter((m) => m.position === '대표이사');
      crumb = [data.company.name];
      title = data.ceo.title;
      sub = `${rows.length}명`;
    } else {
      const dv = data.divisions.find((d) => String(d.id) === dept);
      const team = teams.find((t) => String(t.id) === dept) || (!dv ? teams.find((t) => t.mine) || teams[0] : null);
      if (dv) {
        rows = dv.teams.flatMap((t) => withTeam({ ...t, division: dv }));
        crumb = [data.company.name];
        title = dv.name;
        sub = `${dv.count}명${dv.head ? ` · 본부장 ${dv.head.name}` : ''}`;
      } else {
        rows = withTeam(team);
        crumb = [data.company.name, team.division.name];
        title = team.name;
        sub = `${team.count}명${team.head ? ` · 팀장 ${team.head.name}` : ''}`;
      }
    }
    return { rows, crumb, title, sub };
  }, [data, dept, q]);

  // 목록이 바뀌면 첫 번째 일반 팀원(없으면 첫 사람)을 보여 줍니다.
  useEffect(() => {
    if (!view) return;
    if (view.rows.some((r) => r.id === selId)) return;
    setSelId((view.rows.find((r) => !r.isHead) || view.rows[0])?.id ?? null);
  }, [view, selId]);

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
  if (!view) return <PageLoader />;

  const crumbs = view.crumb;

  return (
    <div className="pg-ToneOrgList pg-root">
      <main className="main">
        <div className="cr">{[...crumbs, view.title].join(' › ')}</div>
        <div className="hh">
          <h1>{view.title}</h1>
          <span>{view.sub}</span>
          <div className="vt">
            <Link to="/org-chart">조직도</Link>
            <a className="on" href="#" onClick={(e) => e.preventDefault()}>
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
            {!view.rows.length && <p style={{ padding: '40px 0', textAlign: 'center', color: '#8b95a1' }}>찾는 사람이 없어요.</p>}
            {view.rows.map((m) => (
              <div className={`r${m.id === selId ? ' on' : ''}`} key={m.id} role="button" tabIndex={0} style={{ cursor: 'pointer' }} onClick={() => setSelId(m.id)}>
                <Face m={m} />
                <div>
                  <b>{m.name}</b>
                  {m.isHead ? (
                    <span className="hd2">{m.position}</span>
                  ) : (
                    <small>{[m.position, m.me ? '나' : m.contract ? '계약직' : null].filter(Boolean).join(' · ')}</small>
                  )}
                </div>
                <span className="m">{m.email}</span>
                <span className={`s${m.present ? '' : ' off'}`}>
                  <i className="dot"></i>
                  {m.present ? '근무 중' : '출근 전'}
                </span>
              </div>
            ))}
          </div>
          {card && (
            <aside className="pf">
              <div className="big">{card.avatarUrl ? <img src={card.avatarUrl} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} /> : card.name.slice(0, 1)}</div>
              <h3>
                {card.name}
                <span>{card.position}</span>
              </h3>
              <div className="tm">{[card.department, card.division].filter(Boolean).join(' · ')}</div>
              <div className="bt">
                <Link className="p" to={card.me ? '/chat' : `/chat?with=${card.id}`}>
                  채팅하기
                </Link>
                <Link className="o" to="/calendar">
                  일정 보기
                </Link>
              </div>
              <div className="kv">
                <span className="k">오늘</span>
                <span>
                  <i className="dot"></i>
                  {card.present ? '근무 중' : '출근 전'}
                </span>
                <span className="k">이메일</span>
                <span>{card.email}</span>
                <span className="k">입사일</span>
                <span>{dateKo(card.hireDate)}</span>
                {card.projects.length > 0 && (
                  <>
                    <span className="k">함께 하는 일</span>
                    <span>
                      {card.projects.map((p) => (
                        <Link key={p} to="/projects">
                          {p}
                        </Link>
                      ))}
                    </span>
                  </>
                )}
              </div>
              <p className="nt">오늘 상태는 출근 기록과 승인된 휴가로만 보여 줘요. 휴가 사유는 보이지 않아요.</p>
            </aside>
          )}
        </div>
      </main>
    </div>
  );
}
