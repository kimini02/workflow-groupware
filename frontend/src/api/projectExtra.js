import api, { unwrap } from './axios';

/**
 * 프로젝트 화면(목록·로드맵·회의록·자료)용 API — V2-UI-02
 * 실제 서버에 아직 없으면 404 를 돌려주고, 화면은 "준비 중인 기능이에요" 한 줄로 대신합니다.
 */
export const projectExtraApi = {
  /** GET /projects/:id/summary → { meetingCount, fileCount } (탭 옆 숫자) */
  summary: (id) => unwrap(api.get(`/projects/${id}/summary`)),

  /**
   * GET /projects/:id/roadmap
   * → { start, end, today, groups:[{ id, name, sub?, start, end, done, total, tone, late?, assignees:[{id,name}],
   *      tasks:[{ key, title, start, end, status:'TODO'|'DOING'|'DONE', late?, assignees:[{id,name}] }] }] }
   * start·end 는 'YYYY-MM-DD'. 막대는 start → end(마감)까지.
   */
  roadmap: (id) => unwrap(api.get(`/projects/${id}/roadmap`)),

  /** GET /projects/:id/meetings → [{ id, date, weekday, title, state:'DRAFT'|'DONE', hasAudio, audioMinutes?, attendeeCount, todoCount }] 최신순 */
  meetings: (id) => unwrap(api.get(`/projects/${id}/meetings`)),
  /**
   * GET /projects/:id/meetings/:mid
   * → { id, title, state, source:'AI'|'MANUAL', date, startTime, endTime?, place?, hasAudio, audioMinutes?, confirmedBy?,
   *     attendees:[{ id, name, absent }], summary, decisions:[{ text, at? }],
   *     todos:[{ id, text, assignee:{id,name}|null, due:'YYYY-MM-DD'|null, taskKey?:string, at?, checked? }],
   *     attachments:[{ name, size }] }
   */
  meeting: (id, mid) => unwrap(api.get(`/projects/${id}/meetings/${mid}`)),
  /** POST /projects/:id/meetings { title, date, startTime, attendeeIds, source:'AI'|'MANUAL', fileName?, fileSize?, minutes? } → { id } */
  createMeeting: (id, body) => unwrap(api.post(`/projects/${id}/meetings`, body)),
  /** PUT /projects/:id/meetings/:mid { summary, decisions:[{text}], todos:[{id?,text,assigneeId,due,checked}] } — 확인하고 저장(체크한 할 일은 업무로 만듦) */
  confirmMeeting: (id, mid, body) => unwrap(api.put(`/projects/${id}/meetings/${mid}`, body)),
  /** DELETE /projects/:id/meetings/:mid — 초안 버리기 */
  discardMeeting: (id, mid) => unwrap(api.delete(`/projects/${id}/meetings/${mid}`)),
  /** POST /projects/:id/meetings/:mid/todos/:tid/task → { taskKey } — '업무로 만들기' */
  todoToTask: (id, mid, tid) => unwrap(api.post(`/projects/${id}/meetings/${mid}/todos/${tid}/task`)),

  /**
   * GET /projects/:id/files
   * → { reports:[{ id, title, state:'DRAFT'|'SENT', author, date }],
   *     files:[{ id, name, kind:'pdf'|'doc'|'img'|'xls'|'aud', source:{ label, to? }, uploader, date, size }] }
   */
  files: (id) => unwrap(api.get(`/projects/${id}/files`)),

  /**
   * GET /projects/:id/reports/draft — 지난주 업무 기록·회의록에서 만든 주간 보고서 초안
   * → { range:'11월 30일(월) – 12월 6일(일)', rangeShort:'11/30 – 12/6',
   *     counts:{ done, doing, late, progress:'10 / 22' }, headline,
   *     lastWeek:[{ text, key, to }], late:[{ text, key, to }], thisWeek:[{ text, key, to }],
   *     help:'', notify:{ id, name, title }|null, visibility:'프로젝트 멤버' }
   */
  reportDraft: (id) => unwrap(api.get(`/projects/${id}/reports/draft`)),
  /** POST /projects/:id/reports { range, headline, lastWeek, late, thisWeek, help } → { id } — 보고서 올리기 */
  publishReport: (id, body) => unwrap(api.post(`/projects/${id}/reports`, body)),
};
