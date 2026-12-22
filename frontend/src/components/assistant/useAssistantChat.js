import { useRef, useState } from 'react';
import { assistantApi } from '@/api/assistant';
import { useAssistantStore } from '@/store/assistantStore';
import { buildHistory, getAssistantError } from '@/lib/assistant';

/**
 * AI 비서 대화 상태. 큰 화면(/assistant)과 화면 속 패널이 함께 씁니다.
 * 대화는 이 훅의 상태에만 있어 화면을 떠나면 사라집니다(서버에도 답을 저장하지 않습니다).
 * context: 패널이 알려 주는 '지금 보는 화면' (예: { projectId })
 */
export default function useAssistantChat(context) {
  const turnOff = useAssistantStore((s) => s.turnOff);
  const remember = useAssistantStore((s) => s.remember);
  const [turns, setTurns] = useState([]);
  const [draft, setDraft] = useState('');
  const sending = useRef(false);
  const nextId = useRef(0);
  const busy = turns.some((turn) => !turn.result && !turn.error);

  const patch = (id, change) => setTurns((list) => list.map((turn) => (turn.id === id ? { ...turn, ...change } : turn)));

  const send = async (text) => {
    const question = text.trim();
    // 화면이 다시 그려지기 전에 Enter가 두 번 눌려도 한 번만 보냅니다.
    if (!question || sending.current) return;
    sending.current = true;
    const id = ++nextId.current;
    const history = buildHistory(turns);
    setTurns((list) => [...list, { id, question }]);
    setDraft('');
    remember(question);
    try {
      const result = await assistantApi.chat(question, history, context);
      patch(id, { result, receivedAt: new Date() });
    } catch (error) {
      if (error?.response?.status === 404) {
        turnOff();
        return;
      }
      patch(id, { error: getAssistantError(error) });
      // 다시 보내기 쉽게 질문을 돌려놓습니다(그 사이 새로 쓴 글이 있으면 그대로 둡니다).
      setDraft((current) => current || question);
    } finally {
      sending.current = false;
    }
  };

  const reset = () => {
    setTurns([]);
    setDraft('');
  };

  return { turns, draft, setDraft, send, reset, busy, started: turns.length > 0, patch };
}
