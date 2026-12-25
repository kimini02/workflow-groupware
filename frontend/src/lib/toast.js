import { create } from 'zustand';

/**
 * 화면 아래 가운데 알림(토스트, 2.5초)
 * 사용: toast('...') / toast.success('저장되었습니다.') / toast.error('실패했습니다.') / toast.info('...')
 */
let seq = 0;

export const useToastStore = create((set) => ({
  toasts: [],
  push: (type, message) => {
    const id = ++seq;
    set((state) => ({ toasts: [...state.toasts, { id, type, message }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 2500);
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));

/** toast('문장') 은 toast.info 와 같습니다 */
export const toast = Object.assign((message) => useToastStore.getState().push('info', message), {
  success: (message) => useToastStore.getState().push('success', message),
  error: (message) => useToastStore.getState().push('error', message),
  info: (message) => useToastStore.getState().push('info', message),
});
