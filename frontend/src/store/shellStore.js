import { create } from 'zustand';
import { shellApi } from '@/api/shell';
import { projectApi } from '@/api/project';
import { leaveApi } from '@/api/leave';

const ok = (r, fallback) => (r.status === 'fulfilled' && r.value ? r.value : fallback);

/** 머리의 메신저 배지, 왼쪽 메뉴의 건수·프로젝트 목록·문의 줄 */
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
      leaveAvailable: ok(leave, {}).available ?? null,
    });
  },
}));
