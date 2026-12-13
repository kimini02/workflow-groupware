import api, { unwrap } from './axios';

/** 로그인·비밀번호·내 정보 (backend/md/12-rest-api-v2-m1.md) */
export const authApi = {
  login: (tenantCode, loginId, password) => unwrap(api.post('/auth/login', { tenantCode, id: loginId, password })),
  findId: (tenantCode, name, email) => unwrap(api.post('/auth/find-id/request', { tenantCode, name, email })),
  requestPasswordReset: (tenantCode, email) => unwrap(api.post('/auth/password/reset/request', { tenantCode, email })),
  verifyPasswordReset: (tenantCode, email, verificationCode) =>
    unwrap(api.post('/auth/password/reset/verify', { tenantCode, email, verificationCode })),
  confirmPasswordReset: (tenantCode, resetProof, newPassword, newPasswordConfirm) =>
    unwrap(api.post('/auth/password/reset/confirm', { tenantCode, resetProof, newPassword, newPasswordConfirm })),
  setupPassword: (tenantCode, setupToken, newPassword) => unwrap(api.post('/auth/password/setup', { tenantCode, setupToken, newPassword })),
  changePassword: (currentPassword, newPassword) => unwrap(api.patch('/me/password', { currentPassword, newPassword })),
  me: () => unwrap(api.get('/me')),
  myPermissions: () => unwrap(api.get('/me/permissions')),
};
