import api, { unwrap } from './axios';

/**
 * 전자문서 — 서명 받을 문서를 보내고(관리자) 받아서 서명(직원), 끝난 문서를 보관합니다. (백엔드에 아직 없음 — 목업 서버가 같은 주소·모양으로 답함)
 * 실제 서버에 없으면 404 → 화면은 "준비 중인 기능이에요" 한 줄.
 */
export const edocApi = {
  /**
   * GET /edocs/sent?status=ACTIVE|SCHEDULED|DONE|RECALLED&q
   * → { counts:{ ACTIVE, SCHEDULED, DONE, RECALLED },
   *     items:[{ id, title, sub, sentDate:'YYYY-MM-DD', due:'YYYY-MM-DD', daysLeft:number(음수면 지남), signed, total, remaining, scheduledAt? }] }
   */
  sent: (params) => unwrap(api.get('/edocs/sent', { params })),
  /**
   * GET /edocs/sent/:id
   * → { id, title, sentDate, due, signed, total, unread, readNotSigned, lastRemind:'MM/DD'|null,
   *     unsigned:[{ name, dept, readAt:'MM/DD'|null }] }   (아직 서명 안 한 사람 전체)
   */
  sentDetail: (id) => unwrap(api.get(`/edocs/sent/${id}`)),
  /** POST /edocs/sent/:id/remind → { count } 서명 안 한 사람에게 다시 알림 */
  remind: (id) => unwrap(api.post(`/edocs/sent/${id}/remind`)),
  /** POST /edocs/sent/:id/recall → { ok } 보내기 취소(회수) */
  recall: (id) => unwrap(api.post(`/edocs/sent/${id}/recall`)),

  /** GET /edocs/templates?q → [{ id, name, desc, pages, usedCount, updatedAt:'YYYY-MM-DD', fieldCount }] 인사 문서 양식 */
  templates: (params) => unwrap(api.get('/edocs/templates', { params })),
  /** GET /edocs/templates/:id → { id, name, desc, pages, usedCount, updatedAt, fields:[칸 이름], note } */
  template: (id) => unwrap(api.get(`/edocs/templates/${id}`)),

  /** GET /edocs/inbox → [{ id, title, from:'인사팀 김하은', sentDate, due, daysLeft, status:'PENDING'|'SIGNED' }] 내가 받은 문서 */
  inbox: () => unwrap(api.get('/edocs/inbox')),
  /**
   * GET /edocs/received/:id
   * → { id, title, from, sentDate, due, daysLeft, status, file:{ name, kind:'HWP', pages },
   *     read:{ done, text:'2쪽 모두 열어 봄 · 12/05' }, values:{ name, empNo, dept, position, base, overtime, total }, signedAt? }
   */
  received: (id) => unwrap(api.get(`/edocs/received/${id}`)),
  /** POST /edocs/received/:id/sign { signature:'data:image/png;base64,…', agreed:true } → { ok, signedAt } */
  sign: (id, body) => unwrap(api.post(`/edocs/received/${id}/sign`, body)),

  /**
   * GET /edocs/send/draft — 문서 보내기 화면의 처음 값(올린 원본·AI가 찾은 칸·받는 사람)
   * → { title, file:{ name, kind, pages, size }, fields:[{ n, label, source, ask? }], payOptions:[{ key, label, hint }],
   *     rule:'고용 형태 · 계약직', people:[{ name, dept, empNo, pay:number|null }],
   *     sendAt:'YYYY-MM-DDTHH:mm', dueAt:'YYYY-MM-DD' }
   */
  sendDraft: () => unwrap(api.get('/edocs/send/draft')),
  /** POST /edocs/send { mode:'NOW'|'LATER', sendAt, dueAt, payMode, pays:{ [이름]: 금액 } } → { id } */
  send: (body) => unwrap(api.post('/edocs/send', body)),

  /**
   * GET /edocs/archive?docId&dept&q&page&size
   * → { docs:[{ id, title, count }], depts:[string], rows:[{ id, name, dept, signedAt:'YYYY-MM-DDTHH:mm' }],
   *     total, page:{ number, totalPages }, retainUntil:'2029년 12월 31일' }
   */
  archive: (params) => unwrap(api.get('/edocs/archive', { params })),
  /**
   * GET /edocs/archive/:id
   * → { docTitle, name, dept, log:[{ at:'MM.DD HH:mm', text, sub?, key? }], viewers:[{ at:'YYYY.MM.DD', text }] }
   */
  archiveDetail: (id) => unwrap(api.get(`/edocs/archive/${id}`)),
};
