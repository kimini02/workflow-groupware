import { create } from 'zustand';

/** 화면 속 AI 패널(플로 동그라미를 누르면 오른쪽에서 열림) */
export const useFloPanelStore = create((set) => ({
  open: false,
  toggle: () => set((s) => ({ open: !s.open })),
  close: () => set({ open: false }),
}));
