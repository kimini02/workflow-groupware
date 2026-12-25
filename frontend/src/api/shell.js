import api, { unwrap } from './axios';

/**
 * 화면 틀(머리·왼쪽 메뉴)에 필요한 건수 모음. 목업 서버에서만 답합니다(백엔드에 같은 주소가 생기면 그대로 붙음).
 * 응답: { messengerUnread, counts: { notices, sign, docForms, endedProjects, requests, teamSize }, help: { attendance } }
 */
export const shellApi = {
  get: () => unwrap(api.get('/meta/shell')),
};
