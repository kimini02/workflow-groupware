import api, { unwrap } from './axios';

/**
 * 채팅 — 1:1·팀·프로젝트·단체 방. (백엔드에 아직 없음 — 목업 서버가 같은 주소·모양으로 답함)
 * 실제 서버에 없으면 404 → 화면은 "준비 중인 기능이에요" 한 줄.
 */
export const chatApi = {
  /**
   * GET /chat/rooms?q
   * → { unread:number, rooms:[{ id, kind:'DM'|'TEAM'|'PROJECT'|'GROUP', name, tag, avatar, lastText, lastAt:'HH:mm'|'어제'|'MM/DD', unread }] }
   */
  rooms: (params) => unwrap(api.get('/chat/rooms', { params })),
  /**
   * GET /chat/rooms/:id
   * → { room:{ id, kind, name, tag, subtitle, present:boolean|null }, days:[{ label:'12월 7일 월요일', messages:[
   *       { id, mine, author, avatar, time:'HH:mm', read:boolean,
   *         type:'TEXT'|'TASK'|'FILE', text?, task?:{ no, status, title, due, assignees, projectId }, file?:{ name, size, kind } } ] }] }
   */
  room: (id) => unwrap(api.get(`/chat/rooms/${id}`)),
  /** POST /chat/rooms/:id/messages { type, text?, file?, taskNo? } → 만들어진 메시지 */
  send: (id, body) => unwrap(api.post(`/chat/rooms/${id}/messages`, body)),
  /** POST /chat/rooms/:id/read → { ok } 방을 열면 안 읽음 0 */
  read: (id) => unwrap(api.post(`/chat/rooms/${id}/read`)),
  /** POST /chat/rooms { userIds:number[], name? } → { id } (한 명이면 1:1, 이미 있으면 그 방) */
  create: (body) => unwrap(api.post('/chat/rooms', body)),
  /**
   * GET /chat/people?q → [{ departmentId, department, count, people:[{ id, name, position, contract, present }] }]
   * 새 채팅에서 고를 사람 (부서별)
   */
  people: (params) => unwrap(api.get('/chat/people', { params })),
};
