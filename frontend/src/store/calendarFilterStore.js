import { create } from 'zustand';

/** 캘린더 왼쪽 메뉴의 켜고 끄기 (화면 안 상태) */
export const useCalendarFilterStore = create((set) => ({
  mine: true,
  team: true,
  company: true,
  toggle: (key) => set((s) => ({ [key]: !s[key] })),
}));
