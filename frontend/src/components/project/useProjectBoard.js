import { useEffect, useState } from 'react';
import { boardApi } from '@/api/project';
import { getErrorMessage } from '@/lib/errors';

/** 프로젝트 화면 공통: 보드 응답(프로젝트·멤버·업무)을 한 번 불러옵니다. */
export default function useProjectBoard(id) {
  const [board, setBoard] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    setBoard(null);
    boardApi
      .board(id)
      .then((b) => alive && setBoard(b))
      .catch((err) => alive && setError(getErrorMessage(err)));
    return () => {
      alive = false;
    };
  }, [id]);
  return { board, error };
}
