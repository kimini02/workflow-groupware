import api, { unwrap } from './axios';

/** 내 승인 휴가·특근 일정 (기존 GET /calendar/events, backend/md/03-rest-api.md 4.6) */
export const calendarApi = {
  /** [{ eventId, title, start, end, type: 'LEAVE' | 'OVERTIME' }] — start·end는 'YYYY-MM-DDTHH:mm:ss' */
  events: (year, month) => unwrap(api.get('/calendar/events', { params: { year, month } })),
};

/** V2-UI-02: 캘린더 화면용 일정 (실제 서버에 없으면 404 → 화면이 기존 events 로 대신함) */
export const scheduleApi = {
  /**
   * GET /calendar/schedule?from=YYYY-MM-DD&to=YYYY-MM-DD
   * → { teamName, items: [{ id, kind: 'me'|'wait'|'team'|'company'|'holiday', title, fullTitle?, start, end,
   *        time?: 'HH:mm', place?, repeat?, status?, approver?, documentId?, unlisted? }] }
   */
  list: (from, to) => unwrap(api.get('/calendar/schedule', { params: { from, to } })),
  /** POST /calendar/schedule { title, date, time?, place?, scope: 'ME'|'TEAM' } → { id } */
  create: (body) => unwrap(api.post('/calendar/schedule', body)),
};
