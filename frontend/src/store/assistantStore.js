import { create } from 'zustand';
import { assistantApi } from '@/api/assistant';

// 디자인 시나리오(목업)의 처음 '최근 질문'
const DESIGN_RECENT = ['이번 주 우리 팀 휴가자', '결재할 문서 몇 개 남았어?', '11월 지각 몇 번이야', '1월 공휴일 알려줘', '연말정산 서류 언제까지지'];

/**
 * AI 비서를 쓸 수 있는지. available: null(아직 모름) | true | false(서버에서 꺼 둠 → 메뉴 숨김)
 * 연결 오류처럼 알 수 없는 실패는 null로 두고 error에 남겨, 다음에 다시 묻습니다.
 */
export const useAssistantStore = create((set, get) => ({
  available: null,
  checking: false,
  error: null,
  // 이번 접속 동안 물어본 질문(왼쪽 '최근 질문'). 서버에는 대화를 저장하지 않습니다.
  recent: import.meta.env.VITE_MOCK_SCENARIO === 'design' ? DESIGN_RECENT : [],

  check: async () => {
    if (get().checking || get().available !== null) return;
    set({ checking: true, error: null });
    try {
      await assistantApi.available();
      set({ available: true, checking: false });
    } catch (error) {
      if (error?.response?.status === 404) set({ available: false, checking: false });
      else set({ error, checking: false });
    }
  },

  turnOff: () => set({ available: false }),

  remember: (question) => set((s) => ({ recent: [question, ...s.recent.filter((q) => q !== question)].slice(0, 5) })),
}));
