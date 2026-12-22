import api, { unwrap } from './axios';

/** 출퇴근·월간 근태표 (backend/md/14-rest-api-v2-m3.md) */
export const attendanceApi = {
  today: () => unwrap(api.get('/attendance/today')),
  clockIn: () => unwrap(api.post('/attendance/clock-in')),
  clockOut: () => unwrap(api.post('/attendance/clock-out')),
  me: (month) => unwrap(api.get('/attendance/me', { params: { month } })),
  monthly: (params) => unwrap(api.get('/attendance/monthly', { params })),
  record: (userId, date) => unwrap(api.get(`/attendance/records/${userId}/${date}`)),
  /** CSV 파일(Blob)과 파일 이름 */
  exportCsv: (params) =>
    api.get('/attendance/monthly/export', { params, responseType: 'blob' }).then((res) => {
      const disposition = res.headers?.['content-disposition'] || '';
      const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1] || `attendance-${params.month}.csv`;
      return { blob: res.data, filename };
    }),
  /** 내 근태 오른쪽 '최근 신청 내역' → [{ id, formCode, title, sub, status, statusLabel }] (실제 서버에 없으면 404) */
  recentRequests: () => unwrap(api.get('/attendance/requests/recent')),
  /** 근무 시간·예상 수당 화면 (실제 서버에 없으면 404 → 수당 칸만 '준비 중') → { month, hourly, parts:[{key,label,hours,rate,amount}], total, note } */
  payEstimate: (params) => unwrap(api.get('/attendance/pay-estimate', { params })),
  rejudge: (date) => unwrap(api.post('/attendance/rejudge', { date })),
};
