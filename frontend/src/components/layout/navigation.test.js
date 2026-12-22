// 메뉴 설정·틀 판정(순수 함수) 확인. 실행: npm test  (Node 내장 test runner, 새 패키지 없음)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adminEntryPath, getAdminGroups, getWorkspaceMenus, isItemActive, resolveArea } from './navigation.js';

// 목업 역할 권한(src/api/mock/db.js)과 같은 값. p('V', 'ALL') → { actions: ['V'], scope: 'ALL' }
const p = (actions, scope = null) => ({ actions, scope });
const ctxOf = (perm, assistant = false) => ({
  assistant,
  can: (menu, action = 'V') => perm[menu]?.actions.includes(action) ?? false,
  scopeOf: (menu) => perm[menu]?.scope ?? null,
});

const chief = ctxOf({
  APPROVAL_INBOX: p(['V']),
  APPROVAL_DRAFT: p(['V', 'C']),
  APPROVAL_FORM: p(['V', 'C', 'U', 'D']),
  MY_ATTENDANCE: p(['V', 'C']),
  ATTENDANCE_MONTHLY: p(['V', 'U'], 'ALL'),
  LEAVE_ADMIN: p(['V', 'C', 'U'], 'ALL'),
  DEPARTMENT: p(['V', 'C', 'U', 'D']),
  EMPLOYEE: p(['V', 'C', 'U'], 'ALL'),
  ROLE: p(['V', 'C', 'U', 'D']),
  PROJECT: p(['V', 'C', 'U'], 'ALL'),
  HOLIDAY: p(['V', 'C', 'U', 'D']),
});
const leader = ctxOf({
  APPROVAL_INBOX: p(['V']),
  APPROVAL_DRAFT: p(['C']),
  MY_ATTENDANCE: p(['V', 'C']),
  ATTENDANCE_MONTHLY: p(['V'], 'DEPT_TREE'),
  LEAVE_ADMIN: p(['V'], 'DEPT_TREE'),
  DEPARTMENT: p(['V']),
  EMPLOYEE: p(['V'], 'DEPT_TREE'),
  PROJECT: p(['V', 'C', 'U'], 'DEPT'),
  HOLIDAY: p(['V']),
});
const employee = ctxOf({
  APPROVAL_INBOX: p(['V']),
  APPROVAL_DRAFT: p(['C']),
  MY_ATTENDANCE: p(['V', 'C']),
  PROJECT: p(['V'], 'SELF'),
  HOLIDAY: p(['V']),
});

const labels = (groups) => groups.flatMap((g) => g.items.map((i) => i.label));
const sideLabels = (ctx, key) => labels(getWorkspaceMenus(ctx).find((m) => m.key === key).side.groups);

test('/holidays: 관리 권한이 있으면 관리자 센터, 보기만 있으면 업무 공간', () => {
  assert.equal(resolveArea('/holidays', chief), 'admin');
  assert.equal(resolveArea('/holidays', leader), 'work');
  assert.equal(resolveArea('/holidays', employee), 'work');
});

test('공휴일 메뉴는 한쪽에만 보인다', () => {
  assert.ok(labels(getAdminGroups(chief)).includes('공휴일'));
  assert.ok(!sideLabels(chief, 'calendar').includes('공휴일'));
  for (const ctx of [leader, employee]) {
    assert.ok(!labels(getAdminGroups(ctx)).includes('공휴일'));
    assert.ok(sideLabels(ctx, 'calendar').includes('공휴일'));
  }
});

test('톱니(관리자 센터 입구): 사원은 없고 팀장·관리소장은 있다', () => {
  assert.equal(adminEntryPath(getAdminGroups(employee)), null);
  assert.equal(adminEntryPath(getAdminGroups(leader)), '/org/employees');
  assert.equal(adminEntryPath(getAdminGroups(chief)), '/org/employees');
});

test('/attendance/monthly: 범위 ALL은 관리자 센터, 아니면 업무 공간', () => {
  assert.equal(resolveArea('/attendance/monthly', chief), 'admin');
  assert.equal(resolveArea('/attendance/monthly', leader), 'work');
  assert.equal(resolveArea('/attendance/monthly', employee), 'work');
  assert.ok(labels(getAdminGroups(chief)).includes('전사 근태'));
  assert.ok(sideLabels(leader, 'attendance').includes('우리 팀 근태'));
  assert.ok(!sideLabels(employee, 'attendance').includes('우리 팀 근태'));
  assert.ok(sideLabels(employee, 'attendance').includes('내 근태'));
  assert.ok(sideLabels(employee, 'attendance').includes('내 연차'));
});

test('관리자 센터 메뉴는 권한이 있을 때만 관리자 틀로 그린다', () => {
  assert.equal(resolveArea('/org/employees', chief), 'admin');
  assert.equal(resolveArea('/org/employees', employee), 'work');
  assert.equal(resolveArea('/attendance', chief), 'work');
  assert.equal(resolveArea('/leaves', chief), 'work');
  assert.deepEqual(labels(getAdminGroups(chief)), [
    '회사 정보',
    '회사 설정',
    '사원',
    '부서',
    '직급',
    '역할·권한',
    '공휴일',
    '결재 양식',
    '근무 시간',
    '전사 근태',
    '연차 관리',
    '월 마감',
    '사용량·실행 기록',
  ]);
});

test('위 메뉴: 전자결재·근태·휴가 이동 경로', () => {
  const menus = getWorkspaceMenus(employee).map((m) => `${m.label}:${m.to}`);
  assert.deepEqual(menus, [
    '홈:/home',
    '전자결재:/approvals',
    '근태·휴가:/attendance',
    '캘린더:/calendar',
    '프로젝트:/projects',
    '공지·게시판:/notices',
    '전자문서:/edocs/inbox',
  ]);
  const noAttendance = ctxOf({ APPROVAL_INBOX: p(['V']) });
  assert.equal(getWorkspaceMenus(noAttendance).find((m) => m.key === 'attendance').to, '/leaves');
});

test('결재함 선택 표시는 경로 + box 값으로 판단한다', () => {
  const items = getWorkspaceMenus(employee)
    .find((m) => m.key === 'approvals')
    .side.groups.flatMap((g) => g.items);
  const active = (path, search) => items.filter((i) => isItemActive(i, path, search)).map((i) => i.label);
  assert.deepEqual(active('/approvals', ''), ['결재할 문서']);
  assert.deepEqual(active('/approvals', '?box=zzz'), ['결재할 문서']);
  assert.deepEqual(active('/approvals', '?box=done'), ['완료']);
  assert.deepEqual(active('/approvals', '?box=drafts'), ['임시 저장']);
  assert.deepEqual(active('/approvals/123', ''), []);
  assert.deepEqual(active('/approvals/new', ''), []);
});

test('AI 비서 위 메뉴는 서버에서 켜져 있을 때만 보인다', () => {
  const perm = { APPROVAL_INBOX: p(['V']) };
  const labelsOf = (ctx) => getWorkspaceMenus(ctx).map((m) => m.label);
  assert.ok(!labelsOf(ctxOf(perm, false)).includes('AI 비서'));
  const on = getWorkspaceMenus(ctxOf(perm, true)).find((m) => m.key === 'assistant');
  assert.equal(on.to, '/assistant');
  assert.equal(on.side.title, 'AI 비서');
});
