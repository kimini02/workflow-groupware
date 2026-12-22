import api, { unwrap } from './axios';

/**
 * 관리자 센터 · 근무 시간 / 회사 설정 (실제 서버에는 아직 없음 → 목업 api/mock/adminRules.js)
 * 서버에 없으면 화면이 "준비 중인 기능이에요"를 보여 줍니다.
 */
export const workHoursApi = {
  /** → { policies:[{ id,name,isDefault,kind:'FIXED'|'FLEX',start,end,flexFrom,flexTo,hours,graceMin,breakStart,breakEnd,days:[1..7],halfCutoff,targets:[{type:'DEPT'|'USER',id,name}],effectiveFrom,reason,timeText,who }], defaultEffectiveFrom } */
  list: () => unwrap(api.get('/work-rules/hours')),
  create: (body) => unwrap(api.post('/work-rules/hours', body)),
  update: (id, body) => unwrap(api.put(`/work-rules/hours/${id}`, body)),
  remove: (id) => unwrap(api.delete(`/work-rules/hours/${id}`)),
  /** → { effectiveFrom, changedCount, before:{start,end,name}, after:{start,end,name}, notes:[], judge:[{date,rule,result:'ok'|'late'}], targetUserIds:[] } */
  preview: (body) => unwrap(api.post('/work-rules/hours/preview', body)),
};

export const companySettingsApi = {
  /** → { settings:{ deadline:'BEFORE'|'NEXT_DAY', saturday:'OVERTIME'|'HOLIDAY', weeklyAlertHours, effectiveFrom }, headcount, nextEffectiveFrom, notes:[] } */
  overtime: () => unwrap(api.get('/company/settings/overtime')),
  saveOvertime: (body) => unwrap(api.put('/company/settings/overtime', body)),
};
