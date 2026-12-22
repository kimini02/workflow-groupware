import api, { unwrap } from './axios';

/** AI 비서. 기능이 꺼져 있으면 서버가 /api/v1/assistant/** 에 404를 돌려줍니다. */
export const assistantApi = {
  available: () => unwrap(api.get('/assistant/available')),
  // 서버가 한 질문에 최대 30초를 쓰므로, 기본 제한(10초)보다 길게 기다립니다.
  /**
   * POST /assistant/chat { question, history, context?: { projectId } }
   * → { status:'ANSWER'|'REFUSE'|'CLARIFY'|'FAILED', refuseReason, answer, links:[{label,path}], requestId,
   *     // 아래는 목업(V2-UI-02)만 채우는 선택 항목. 실제 서버 답에는 없어도 화면이 깨지지 않습니다.
   *     source?: '승인된 휴가 기준', answeredAt?: 'HH:MM',
   *     table?: { rows:[{ name, me, kind, period }] },
   *     tasks?: [{ key, id, title, due, late, who }], note?: string,
   *     draft?: { kind:'LEAVE', title, rows:[[라벨, 값|null]], edit: '/approvals/new?…', payload:{ formCode, body } },
   *     split?: { projectId, parentId, parentKey, items:[{ text, assigneeId, due, checked }] } }
   * 문장 안 **굵게**, [[빨간 굵게]] 표시를 씁니다.
   */
  chat: (question, history, context) =>
    unwrap(api.post('/assistant/chat', { question, history, ...(context ? { context } : {}) }, { timeout: 40000 })),
  feedback: (requestId, reason) => unwrap(api.post('/assistant/feedback', { requestId, reason })),
};
