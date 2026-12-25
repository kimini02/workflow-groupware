import { create } from 'zustand';
import { shellApi } from '@/api/shell';
import { projectApi } from '@/api/project';
import { leaveApi } from '@/api/leave';

const ok = (r, fallback) => (r.status === 'fulfilled' && r.value ? r.value : fallback);

/** 머리의 메신저 배지, 왼쪽 메뉴의 건수·프로젝트 목록·문의 줄 */
const leaveLeft = (b) => (b.available == null ? null : b.available + (b.reserved || 0));

export const useShellStore = create((set) => ({
  messengerUnread: 0,
  counts: {},
  help: {},
  projects: [],
  leaveAvailable: null,

  load: async () => {
    const [shell, projects, leave] = await Promise.allSettled([
      shellApi.get(),
      projectApi.list({ size: 50 }),
      leaveApi.balance(),
    ]);
    const s = ok(shell, {});
    set({
      messengerUnread: s.messengerUnread ?? 0,
      counts: s.counts ?? {},
      help: s.help ?? {},
      projects: ok(projects, { content: [] }).content || [],
      // 남은 연차 = 총 − 사용 완료 (신청 중인 일수도 아직 남은 것으로 셈, 시안 기준)
      leaveAvailable: leaveLeft(ok(leave, {})),
    });
  },
}));
