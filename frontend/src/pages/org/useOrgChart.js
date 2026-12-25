import { useEffect, useState } from 'react';
import { orgChartApi } from '@/api/orgChart';
import { getErrorMessage } from '@/lib/errors';

let cache = null;

/** 조직도 한 번 불러와 화면들이 같이 씁니다. { data, missing, error } */
export function useOrgChart() {
  const [state, setState] = useState(cache ? { data: cache } : {});
  useEffect(() => {
    let alive = true;
    orgChartApi
      .chart()
      .then((data) => {
        cache = data;
        if (alive) setState({ data });
      })
      .catch((err) => {
        if (!alive) return;
        if (err?.response?.status === 404 && !err?.response?.data?.code) setState({ missing: true });
        else setState({ error: getErrorMessage(err) });
      });
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

export const dateKo = (iso) => {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
};
