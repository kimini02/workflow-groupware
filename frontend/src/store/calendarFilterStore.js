import { create } from 'zustand';

/** 캘린더 왼쪽 메뉴의 켜고 끄기 (화면 안 상태) + 팀 이름(왼쪽 메뉴 '플랫폼개발팀 6명') */
export const useCalendarFilterStore = create((set) => ({
  mine: true,
  team: true,
  company: true,
  teamName: '',
  toggle: (key) => set((s) => ({ [key]: !s[key] })),
  setTeamName: (teamName) => set({ teamName }),
}));
