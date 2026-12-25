import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { useOrgChart } from '@/pages/org/useOrgChart';

const row = 'mb-0.5 flex h-[36px] items-center rounded px-2.5 text-sm';

/** 조직도 목록 화면의 왼쪽 메뉴(시안 ⑦-12b): 검색 + 회사 > 본부 > 팀 트리 */
export default function OrgTreeSide({ onNavigate }) {
  const { data } = useOrgChart();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [closed, setClosed] = useState({});
  const dept = params.get('dept');
  const q = params.get('q') || '';

  const setQuery = (v) => {
    const next = new URLSearchParams(params);
    if (v) next.set('q', v);
    else next.delete('q');
    navigate(`/org-chart/list?${next.toString()}`, { replace: true });
  };

  return (
    <div className="flex min-h-full flex-col leading-[normal]">
      <h2 className="mb-[18px] ml-2.5 text-[21px] font-extrabold text-ink">조직도</h2>
      <input
        value={q}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="이름·부서 검색"
        aria-label="이름·부서 검색"
        className="mb-5 h-[38px] w-full rounded border border-[#d1d6db] px-3 text-[13px] outline-none focus:border-brand"
      />
      {data && (
        <ul>
          <li>
            <Link
              to="/org-chart/list?dept=all"
              onClick={onNavigate}
              className={cn(row, 'font-extrabold text-ink', dept === 'all' && 'bg-brand-soft text-brand-strong')}
            >
              {data.company.name}
              <small className="ml-auto text-[12px] font-medium text-ink-4">{data.company.count}</small>
            </Link>
          </li>
          <li>
            <Link
              to="/org-chart/list?dept=ceo"
              onClick={onNavigate}
              className={cn(row, 'pl-5 text-ink-2', dept === 'ceo' && 'bg-brand-soft font-extrabold text-brand-strong')}
            >
              {data.ceo.title}
              <small className="ml-auto text-[12px] font-medium text-ink-4">1</small>
            </Link>
          </li>
          {data.divisions.map((dv) => {
            const holds = dept === String(dv.id) || dv.teams.some((t) => String(t.id) === dept);
            const isOpen = closed[dv.id] === undefined ? holds || dv.teams.some((t) => t.mine) && !dept : !closed[dv.id];
            return (
              <li key={dv.id}>
                <div className={cn(row, 'pl-3 font-bold text-ink', dept === String(dv.id) && 'bg-brand-soft text-brand-strong')}>
                  <button
                    type="button"
                    aria-label={isOpen ? '접기' : '펼치기'}
                    className="mr-1.5 flex w-3 items-center justify-center text-ink-4"
                    onClick={() => setClosed((c) => ({ ...c, [dv.id]: isOpen }))}
                  >
                    <svg viewBox="0 0 10 10" className="h-2 w-2 fill-current" aria-hidden="true">
                      <path d={isOpen ? 'M1 3h8L5 8z' : 'M3 1v8l5-4z'} />
                    </svg>
                  </button>
                  <Link to={`/org-chart/list?dept=${dv.id}`} onClick={onNavigate} className="flex flex-1 items-center">
                    {dv.name}
                    <small className="ml-auto text-[12px] font-medium text-ink-4">{dv.count}</small>
                  </Link>
                </div>
                {isOpen && (
                  <ul>
                    {dv.teams.map((t) => {
                      const on = dept === String(t.id) || (!dept && t.mine);
                      return (
                        <li key={t.id}>
                          <Link
                            to={`/org-chart/list?dept=${t.id}`}
                            onClick={onNavigate}
                            aria-current={on ? 'page' : undefined}
                            className={cn(row, 'pl-[34px]', on ? 'bg-brand-soft font-extrabold text-brand-strong' : 'text-ink-2 hover:bg-gray-100')}
                          >
                            {t.name}
                            <small className="ml-auto text-[12px] font-medium text-ink-4">{t.count}</small>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
