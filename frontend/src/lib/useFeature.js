import { useEffect, useState } from 'react';

/**
 * 서버에 아직 없는 기능의 API를 부를 때: 불러오는 중 / 성공 / 서버에 없음(unavailable)을 구분합니다.
 * unavailable 이면 화면은 '준비 중인 기능이에요'를 보여 줍니다.
 * load 는 안정된 함수(모듈 밖 또는 useCallback)여야 합니다.
 */
export function useFeature(load, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, unavailable: false, error: null });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    load()
      .then((data) => alive && setState({ data, loading: false, unavailable: false, error: null }))
      .catch((error) => {
        if (!alive) return;
        const status = error?.response?.status;
        const unavailable = !error?.response || status === 404 || status === 405;
        setState({ data: null, loading: false, unavailable, error });
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  return { ...state, reload: () => setTick((t) => t + 1), setData: (data) => setState((s) => ({ ...s, data })) };
}
